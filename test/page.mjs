/** Opens every city in one browser, makes a poster and looks at the file.   node test/page.mjs chromium|firefox|webkit */
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname} from 'node:path';
import * as engines from 'playwright';

const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2'};
const root = new URL('../', import.meta.url);
const server = createServer((ask, answer) => {
	const path = new URL(ask.url, 'http://here').pathname.slice(1) || 'index.html';
	try {
		const body = readFileSync(new URL(extname(path) ? path : `${path}.html`, root));
		answer.writeHead(200, {'content-type': TYPES[extname(path) || '.html'] ?? 'application/octet-stream'}).end(body);
	} catch { answer.writeHead(404).end(); }
}).listen(0);
await new Promise(done => server.once('listening', done));
const home = `http://localhost:${server.address().port}/`;

const name = process.argv[2] ?? 'chromium';
const browser = await engines[name].launch();
try {
	for (const city of readdirSync(new URL('data/', root))) {
		const page = await browser.newPage({viewport: {width: 1280, height: 860}});
		const faults = [];
		page.on('pageerror', error => faults.push(error.message));
		page.on('console', message => { if (message.type() === 'error') { faults.push(message.text()); } });
		page.on('request', ask => { if (!/^(blob|data):/.test(ask.url()) && !ask.url().startsWith(home)) { faults.push(`asked ${ask.url()}`); } });
		await page.goto(home + city);
		await page.waitForFunction(() => document.documentElement.dataset.ready);
		const {places} = JSON.parse(readFileSync(new URL(`data/${city}/places.json`, root)));
		assert.equal(await page.locator('#place option').count(), places.length);
		assert.equal(await page.locator('#map path').count(), places.length);

		// Another place from the list and one from the map.
		await page.selectOption('#place', places[3].file);
		await page.waitForFunction(text => document.getElementById('title').value === text, places[3].title ?? places[3].name);
		await page.locator(`#map path[data-file="${places[5].file}"]`).dispatchEvent('click');
		await page.waitForFunction(text => document.getElementById('title').value === text, places[5].title ?? places[5].name);
		if (await page.locator('#grow').count()) {
			await page.click('#grow');
			await page.waitForFunction(() => Number(document.getElementById('year').textContent) > 1900);
			await page.click('[data-by=built]');
			assert.equal(await page.locator('#year').textContent(), '');
			assert.match(await page.locator('#ask').textContent(), /^How old is /);
		}
		assert.equal(new URL(page.url()).hash, `#${places[5].file}`);
		await page.locator('[data-look=brick]').click();
		await page.fill('#title', 'Home');

		// The poster is a picture and not one flat colour.
		await page.waitForTimeout(700);
		const colours = await page.evaluate(() => {
			const canvas = document.getElementById('poster');
			const {data} = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
			const seen = new Set();
			for (let i = 0; i < data.length; i += 404) { seen.add(data[i] << 16 | data[i + 1] << 8 | data[i + 2]); }
			return seen.size;
		});
		assert.ok(colours > 100, `only ${colours} colours`);

		for (const [size, high, dots] of [['5400', 7200, 300], ['3543', 4724, 300], ['1500', 2000, 144]]) {
			await page.selectOption('#size', size);
			const [file] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
			assert.equal(file.suggestedFilename(), `${places[5].file}-brick-${size}.png`);
			const png = readFileSync(await file.path());
			assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [Number(size), high]);
			assert.equal(png.toString('latin1', 37, 41), 'pHYs');
			assert.equal(Math.round(png.readUInt32BE(41) * 0.0254), dots);
			await page.waitForFunction(() => !document.getElementById('download').disabled);
		}
		await page.screenshot({path: `page-${name}-${city}.png`});
		await page.setViewportSize({width: 390, height: 844});
		assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
		await page.screenshot({path: `page-${name}-${city}-phone.png`});
		assert.deepEqual(faults, []);
		// An address can name a place. Anything else opens the first one.
		await page.goto('about:blank');
		await page.goto(`${home}${city}#${places[7].file}`);
		await page.waitForFunction(() => document.documentElement.dataset.ready);
		assert.equal(await page.inputValue('#place'), places[7].file);
		await page.goto('about:blank');
		await page.goto(`${home}${city}#<img src=x onerror=alert(1)>`);
		await page.waitForFunction(() => document.documentElement.dataset.ready);
		assert.equal(await page.inputValue('#place'), JSON.parse(await page.locator('#city').textContent()).start);
		assert.deepEqual(faults, []);
		console.log(`${name}: ${city} works, ${colours} colours`);
		await page.close();
	}
} finally {
	await browser.close();
	server.close();
}
