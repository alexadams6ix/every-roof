/** Every poster file must be whole: the counts in its head have to use up all of its numbers. */
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {bestRoom, limitOf, quietness} from '../src/space.js';

const root = new URL('../data/', import.meta.url);

for (const city of readdirSync(root)) {
	const {places, sheet} = JSON.parse(readFileSync(new URL(`${city}/places.json`, root), 'utf8'));
	test(`${city}: the list and the files agree`, () => {
		const files = readdirSync(new URL(`${city}/`, root)).filter(name => name.endsWith('.bin')).map(name => name.slice(0, -4));
		assert.deepEqual(files.sort(), places.map(place => place.file).sort());
		assert.equal(new Set(places.map(place => place.name)).size, places.length);
		assert.ok(sheet > 200 && sheet < 3000);
	});
	test(`${city}: every file is whole`, () => {
		for (const place of places) {
			const raw = gunzipSync(readFileSync(new URL(`${city}/${place.file}.bin`, root)));
			const long = raw.readUInt32LE(0);
			const head = JSON.parse(raw.toString('utf8', 4, 4 + long));
			const at = i => raw.readInt16LE(4 + long + 2 * i);
			let i = 0;
			let inside = 0;
			for (const [name, many] of head.layers) {
				for (let n = 0; n < many; n++) {
					if (name === 'house') {
						assert.ok(at(i++) >= 0);
						if (head.built) { const year = at(i++); assert.ok(year === 0 || (year >= 1600 && year <= 2026), `${place.name}: ${year}`); }
					}
					const points = at(i++);
					assert.ok(points > 1, `${place.name}: ${name} with ${points} points`);
					let [x, y] = [at(i++), at(i++)];
					for (let p = 1; p < points; p++) { x += at(i++); y += at(i++); }
					if (name === 'edge') { assert.ok(x > 100 && x < 5900 && y > 100 && y < 7900, `${place.name} leaves the poster`); inside++; }
				}
			}
			assert.equal(4 + long + 2 * i, raw.length, `${place.name}: numbers left over`);
			assert.ok(inside, `${place.name} has no outline`);
			assert.equal(head.name, place.name);
			assert.equal(place.high.length, head.limits.high.length + 1);
			assert.equal(place.high.reduce((a, b) => a + b), place.houses, `${place.name}: heights and buildings differ`);
			assert.deepEqual(place.high, head.high);
			if (head.built) { assert.ok(place.built.reduce((a, b) => a + b) <= place.houses && place.built.length === head.limits.built.length + 1); }
			assert.match(place.line, /^M\d+ \d+l/);
		}
	});
}

test('the title takes the empty half', () => {
	const [cols, rows] = [12, 16];
	const busy = Float32Array.from({length: cols * rows}, (_, i) => (i < cols * 8 ? 1 : 0));
	const room = bestRoom({quiet: quietness(busy, limitOf(busy)), cols, rows}, new Float32Array(cols * rows).fill(1), {top: 0, right: 0, bottom: 0, left: 0});
	assert.deepEqual([room.col, room.row, room.w, room.h], [0, 8, 12, 8]);
});
