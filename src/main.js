import {STEPS, open} from './file.js';
import {LOOKS} from './looks.js';
import {draw} from './poster.js';
import {withDots} from './png.js';

const $ = id => document.getElementById(id);
const city = JSON.parse($('city').textContent);
const [canvas, pick, title, line, size, key, map, hint] = ['poster', 'place', 'title', 'line', 'size', 'download', 'map', 'hint'].map($);
const STRETCH = ['ultra-condensed', 'extra-condensed', 'condensed', 'semi-condensed', 'normal', 'semi-expanded', 'expanded', 'extra-expanded'];
/** Everything the poster shows at this moment. */
const now = {place: null, sheet: null, look: 'night'};
let places = [];
let asked = 0;
let waiting = 0;

const words = () => ({look: LOOKS[now.look], title: title.value, left: line.value, right: `${now.place.houses.toLocaleString('en')} buildings`, credit: city.credit});

/** Draws at the next picture, once, however often it was asked for. */
function paint() {
	cancelAnimationFrame(waiting);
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
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
	canvas.animate([{opacity: 0.15, transform: 'scale(.992)'}, {opacity: 1, transform: 'none'}], {duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)'});
}

/** The bars under the poster: how many buildings there are of each height. */
function tell({name, houses, steps, km2}) {
	$('of').textContent = name;
	$('facts').textContent = `${houses.toLocaleString('en')} buildings on ${km2.toFixed(1)} square kilometres.`;
	const most = Math.max(...steps);
	[...$('bars').children].forEach((bar, step) => {
		bar.style.setProperty('--part', steps[step] / most);
		bar.querySelector('b').textContent = steps[step].toLocaleString('en');
	});
}

async function go(file) {
	const place = places.find(one => one.file === file);
	const turn = ++asked;
	pick.value = file;
	for (const path of map.children) { path.classList.toggle('on', path.dataset.file === file); }
	hint.textContent = '';
	tell(place);
	try {
		const sheet = await open(`${city.data}/${file}.bin`);
		if (turn !== asked) { return; }
		const [north, east] = place.at;
		Object.assign(now, {place, sheet});
		$('said').textContent = '';
		title.value = place.name;
		line.value = `${city.name}, ${Math.abs(north).toFixed(3)}° ${north > 0 ? 'N' : 'S'} ${Math.abs(east).toFixed(3)}° ${east > 0 ? 'E' : 'W'}`;
		key.disabled = false;
		paint();
		arrive();
	} catch {
		if (turn === asked) { $('said').textContent = `${place.name} did not load. Please try again.`; }
	}
}

function wear(name) {
	now.look = name;
	const {ground, title: ink, small, house} = LOOKS[name];
	const root = document.documentElement.style;
	for (const [key_, value] of Object.entries({ground, ink, small, mark: house[3]})) { root.setProperty(`--${key_}`, value); }
	[...$('bars').children].forEach((bar, step) => bar.style.setProperty('--bar', house[step]));
	document.documentElement.dataset.light = Number.parseInt(ground.slice(1, 3), 16) > 128;
	for (const button of $('looks').children) { button.setAttribute('aria-pressed', button.dataset.look === name); }
	paint();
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

async function save() {
	key.disabled = true;
	const label = key.textContent;
	key.textContent = 'Drawing …';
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
		big.width = 0;
		$('said').textContent = width < wanted ? 'This device can’t draw the bigger size, so you got the next smaller one.' : 'Your poster is in your downloads.';
	} catch {
		$('said').textContent = 'That did not work. Please try a smaller size.';
	}
	key.textContent = label;
	key.disabled = false;
}

function buildLooks() {
	for (const [name, look] of Object.entries(LOOKS)) {
		const button = document.createElement('button');
		button.type = 'button';
		button.dataset.look = name;
		button.append(look.name);
		button.style.setProperty('--swatch', `linear-gradient(90deg, ${look.ground} 0 34%, ${look.house[1]} 0 56%, ${look.house[4]} 0 78%, ${look.ways.big} 0)`);
		button.onclick = () => { wear(name); arrive(); };
		$('looks').append(button);
	}
}

function buildBars() {
	[`under ${STEPS[0]}`, ...STEPS.slice(1).map((high, i) => `${STEPS[i]} to ${high}`), `over ${STEPS.at(-1)}`].forEach(label => {
		const bar = document.createElement('li');
		bar.append(document.createElement('b'), document.createElement('i'), label);
		$('bars').append(bar);
	});
}

function buildMap(high) {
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

buildLooks();
buildBars();
wear(city.look ?? 'night');
pick.onchange = () => go(pick.value);
$('any').onclick = () => go(places[Math.floor(Math.random() * places.length)].file);
title.oninput = line.oninput = paint;
key.onclick = save;
new ResizeObserver(paint).observe(canvas.parentElement);
const [answer] = await Promise.all([
	fetch(`${city.data}/places.json`).then(one => one.json()),
	...STRETCH.map(width => document.fonts.load(`${width} 800 40px Anybody`)),
	document.fonts.load('500 40px Anybody'),
]);
({places} = answer);
buildMap(answer.high);
await go(city.start);
document.documentElement.dataset.ready = 'yes';
