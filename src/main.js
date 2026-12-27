import {name as nameAddress, named, onNew} from './address.js';
import {list, open, step} from './file.js';
import {LOOKS} from './looks.js';
import {withDots} from './png.js';
import {draw, fillHouses, scale} from './poster.js';

const $ = id => document.getElementById(id);
const city = JSON.parse($('city').textContent);
const [canvas, pick, title, line, size, key, map, hint, said] = ['poster', 'place', 'title', 'line', 'size', 'download', 'map', 'hint', 'said'].map(id => $(id));
const STRETCH = ['ultra-condensed', 'extra-condensed', 'condensed', 'semi-condensed', 'normal', 'semi-expanded', 'expanded', 'extra-expanded'];
/** Seconds that a neighbourhood takes to grow. */
const GROW = 8;
/** Everything the poster shows at this moment. */
const now = {place: null, sheet: null, look: 'night', by: 'high'};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let places = [];
let asked = 0;
let waiting = 0;
let growing = 0;

const words = () => {
	const {labels, unit} = city.scales[now.by];
	return {look: LOOKS[now.look], by: now.by, labels: labels.with(-1, `${labels.at(-1)} ${unit}`.trim()), title: title.value, left: line.value,
		right: `${now.place.houses.toLocaleString('en')} buildings`, credit: city.credit};
};

/** Draws at the next picture, once, however often it was asked for. */
function paint() {
	cancelAnimationFrame(waiting);
	stop();
	waiting = requestAnimationFrame(() => {
		if (!now.sheet) { return; }
		const sharp = Math.min(2, devicePixelRatio || 1);
		canvas.width = Math.max(300, Math.round(canvas.clientWidth * sharp));
		canvas.height = Math.round(canvas.width * 4 / 3);
		draw(canvas.getContext('2d'), now.sheet, words());
		canvas.setAttribute('aria-label', `Poster: the buildings and streets of ${now.place.name}, ${city.name}`);
	});
}

function arrive() {
	if (calm.matches) { return; }
	canvas.animate([{opacity: 0.15, transform: 'scale(.992)'}, {opacity: 1, transform: 'none'}], {duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)'});
}

function stop() {
	growing++;
	if ($('year')) { $('year').textContent = ''; }
}

/** Puts the houses on the empty map in the order in which they were built. */
function grow() {
	if (!now.sheet) { return; }
	cancelAnimationFrame(waiting);
	stop();
	press('built');
	const turn = growing;
	const {sheet} = now;
	const look = LOOKS[now.look];
	const brush = canvas.getContext('2d');
	draw(brush, sheet, {...words(), labels: [], right: '', empty: true});
	const {built} = sheet.limits;
	const years = [...sheet.bundle(house => house.built || Infinity)];
	const last = new Date().getFullYear();
	const first = Math.max(1840, Math.min(last, years[0]?.[0] ?? last));
	const start = performance.now();
	const frame = time => {
		if (turn !== growing) { return; }
		const part = Math.min(1, Math.max(0, time - start) / 1000 / GROW);
		const exact = first + (last - first) * part;
		const year = calm.matches ? Math.floor(exact / 10) * 10 : Math.floor(exact);
		brush.save();
		scale(brush);
		// Houses of an unknown year (Infinity) come with the last step.
		const until = part < 1 ? year : Infinity;
		while (years.length && years[0][0] <= until) {
			const [when, path] = years.shift();
			fillHouses(brush, path, look, 'built', when < Infinity ? step(when, built) : -1);
		}
		brush.restore();
		$('year').textContent = part < 1 ? year : last;
		if (part < 1) { requestAnimationFrame(frame); } else { setTimeout(() => { if (turn === growing) { paint(); } }, 1200); }
	};
	requestAnimationFrame(frame);
}

/** The bars: how many buildings there are of each height or age. */
function tell() {
	const {place, by, look} = now;
	const {ask, note, labels} = city.scales[by];
	const most = Math.max(...place[by]);
	$('ask').textContent = `${ask} is ${place.name}?`;
	$('facts').textContent = `${place.houses.toLocaleString('en')} buildings on ${city.area(place.km2)}.`;
	$('note').textContent = note;
	[...$('bars').children].forEach((bar, i) => {
		const [many, , label] = bar.children;
		many.textContent = place[by][i].toLocaleString('en');
		label.textContent = labels[i];
		bar.style.setProperty('--part', place[by][i] / most);
		bar.style.setProperty('--bar', LOOKS[look][by][i]);
	});
}

function show() {
	if (now.place) { tell(); }
	paint();
}

/** Says what the colours of the houses mean. */
function press(by) {
	now.by = by;
	for (const button of document.querySelectorAll('[data-by]')) { button.setAttribute('aria-pressed', button.dataset.by === by); }
	tell();
}

async function go(file, picked = true) {
	const place = places.find(one => one.file === file);
	const turn = ++asked;
	pick.value = file;
	for (const path of map.children) { path.classList.toggle('on', path.dataset.file === file); }
	hint.textContent = '';
	try {
		const sheet = await open(city.files ? `${city.files}${place.cdn}.bin` : `${city.data}/${file}.bin`);
		if (turn !== asked) { return; }
		const [north, east] = place.at;
		Object.assign(now, {place, sheet});
		said.textContent = '';
		title.value = place.title ?? place.name;
		line.value = `${city.name}, ${Math.abs(north).toFixed(3)}° ${north > 0 ? 'N' : 'S'} ${Math.abs(east).toFixed(3)}° ${east > 0 ? 'E' : 'W'}`;
		key.disabled = false;
		show();
		arrive();
		if (picked) { nameAddress(file); }
	} catch {
		if (turn === asked) { said.textContent = `${place.name} did not load. Please try again.`; }
	}
}

function wear(name) {
	now.look = name;
	const {ground, title: ink, small, high} = LOOKS[name];
	const root = document.documentElement;
	for (const [part, value] of Object.entries({ground, ink, small, mark: high[3]})) { root.style.setProperty(`--${part}`, value); }
	root.dataset.light = Number.parseInt(ground.slice(1, 3), 16) > 128;
	for (const button of $('looks').children) { button.setAttribute('aria-pressed', button.dataset.look === name); }
	show();
}

/** A canvas of this size, or nothing when the device can't make one that big. */
function sheetOf(width) {
	const big = document.createElement('canvas');
	big.width = width;
	big.height = width * 4 / 3;
	const brush = big.getContext('2d');
	if (!brush) { return null; }
	brush.fillRect(big.width - 1, big.height - 1, 1, 1);
	return brush.getImageData(big.width - 1, big.height - 1, 1, 1).data[3] ? big : null;
}

/** Gives the memory of a big canvas back. */
const drop = big => { big.width = 0; };

async function save() {
	const label = key.textContent;
	const busy = on => {
		key.disabled = on;
		key.textContent = on ? 'Drawing …' : label;
	};
	busy(true);
	await new Promise(done => setTimeout(done, 30));
	try {
		const wanted = Number(size.value);
		const width = [5400, 3543, 1500].find(one => one <= wanted && sheetOf(one));
		const big = sheetOf(width);
		draw(big.getContext('2d'), now.sheet, words());
		const blob = await withDots(await new Promise(done => big.toBlob(done, 'image/png')), width === 1500 ? 144 : 300);
		const link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = `${now.place.file}-${now.look}-${width}.png`;
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 60000);
		drop(big);
		said.textContent = width < wanted ? 'This device can’t draw the bigger size, so you got the next smaller one.' : 'Your poster is in your downloads.';
	} catch {
		said.textContent = 'That did not work. Please try a smaller size.';
	}
	busy(false);
}

function build(high) {
	for (const [name, look] of Object.entries(LOOKS)) {
		const button = document.createElement('button');
		button.type = 'button';
		button.dataset.look = name;
		button.append(look.name);
		button.style.setProperty('--swatch', `linear-gradient(90deg, ${look.ground} 0 34%, ${look.high[1]} 0 56%, ${look.high[4]} 0 78%, ${look.ways.big} 0)`);
		button.onclick = () => { wear(name); arrive(); };
		$('looks').append(button);
	}
	for (let i = 0; i < 6; i++) {
		const bar = document.createElement('li');
		bar.append(document.createElement('b'), document.createElement('i'), document.createElement('span'));
		$('bars').append(bar);
	}
	map.setAttribute('viewBox', `-4 -4 1008 ${high + 8}`);
	for (const {file, name, line: outline} of places) {
		const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		path.setAttribute('d', outline);
		path.dataset.file = file;
		path.onclick = () => go(file);
		path.onpointerenter = () => { hint.textContent = name; };
		map.append(path);
		pick.append(new Option(name, file));
	}
	map.onpointerleave = () => { hint.textContent = ''; };
}

city.area = km2 => (city.miles ? `${(km2 / 2.58999).toFixed(1)} square miles` : `${km2.toFixed(1)} square kilometres`);
const [answer] = await Promise.all([
	list(`${city.data}/places.json`),
	...STRETCH.map(width => document.fonts.load(`${width} 800 40px Anybody`)),
	document.fonts.load('500 40px Anybody'),
]);
({places} = answer);
build(answer.sheet);
wear(city.look);
pick.onchange = () => go(pick.value);
$('any').onclick = () => go(places[Math.floor(Math.random() * places.length)].file);
title.oninput = line.oninput = paint;
key.onclick = save;
for (const button of document.querySelectorAll('[data-by]')) { button.onclick = () => { press(button.dataset.by); paint(); }; }
if ($('grow')) { $('grow').onclick = grow; }
let wide = 0;
new ResizeObserver(() => { if (canvas.clientWidth !== wide) { wide = canvas.clientWidth; paint(); } }).observe(canvas.parentElement);
onNew(() => { if (named(places)) { go(named(places)); } });
await go(named(places) ?? city.start, false);
document.documentElement.dataset.ready = 'yes';
