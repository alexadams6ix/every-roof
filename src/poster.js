/** Draws a poster: the neighbourhood in full light, the city around it faint, and the title where it is quiet. */
import {bestRoom, limitOf, quietness} from './space.js';
import {set, suits} from './title.js';

export const WIDE = 6000;
export const HIGH = 8000;
const COLS = 42;
const ROWS = 56;
const SIDE = WIDE / COLS;
/** Squares that stay free along the edges. The small line stands below. */
const EDGE = {top: 3, right: 3, bottom: 5, left: 3};
/** Metres of a street on the ground, and its least width on the poster. */
const WAYS = [['creek', 5, 5], ['path', 2, 3], ['lane', 4, 4], ['rail', 4, 5], ['small', 8, 7], ['mid', 12, 13], ['big', 17, 20], ['motor', 20, 24]];

/** How much goes on in each square, and the best place for the title there. */
export function place(sheet, text) {
	const rough = document.createElement('canvas');
	rough.width = COLS * 4;
	rough.height = ROWS * 4;
	const canvas = rough.getContext('2d', {willReadFrequently: true});
	canvas.scale(rough.width / WIDE, rough.width / WIDE);
	canvas.fillRect(0, 0, WIDE, HIGH);
	canvas.lineWidth = 60;
	for (const [name, light] of [['mid', '#111'], ['rail', '#111'], ['big', '#2a2a2a'], ['motor', '#444'], ['water', '#1c1c1c']]) {
		canvas.strokeStyle = light;
		canvas.stroke(sheet.shapes[name]);
	}
	canvas.fillStyle = '#fff';
	canvas.strokeStyle = '#fff';
	canvas.lineWidth = 150;
	canvas.fill(sheet.shapes.edge);
	canvas.stroke(sheet.shapes.edge);
	const {data} = canvas.getImageData(0, 0, rough.width, rough.height);
	const busy = new Float32Array(COLS * ROWS);
	for (let y = 0; y < rough.height; y++) {
		for (let x = 0; x < rough.width; x++) { busy[(y >> 2) * COLS + (x >> 2)] += data[4 * (y * rough.width + x)] / 255 / 16; }
	}
	const quiet = quietness(busy, limitOf(busy));
	const room = bestRoom({quiet, cols: COLS, rows: ROWS}, suits(text, {cols: COLS, rows: ROWS, side: SIDE}), EDGE);
	return room && {x: room.col * SIDE, y: room.row * SIDE, w: room.w * SIDE, h: room.h * SIDE};
}

/** A small arrow that points north on the turned map. */
function north(canvas, x, y, turn, colour) {
	canvas.save();
	canvas.translate(x, y);
	canvas.rotate(-turn * Math.PI / 180);
	canvas.fillStyle = colour;
	canvas.beginPath();
	canvas.moveTo(0, -78); canvas.lineTo(38, 62); canvas.lineTo(0, 30); canvas.lineTo(-38, 62);
	canvas.fill();
	canvas.restore();
}

/** Six small squares that say what the colours mean, from right to left. */
function legend(canvas, x, y, colours, labels, ink) {
	canvas.textAlign = 'right';
	for (let i = labels.length - 1; i >= 0; i--) {
		canvas.fillStyle = ink;
		canvas.fillText(labels[i], x, y);
		x -= canvas.measureText(labels[i]).width + 64;
		canvas.fillStyle = colours[i];
		canvas.fillRect(x, y - 38, 42, 42);
		x -= 56;
	}
	canvas.textAlign = 'left';
}

/**
 * @param {CanvasRenderingContext2D} canvas
 * @param {object} sheet from `open`
 * @param {object} how
 * @param {object} how.look from `LOOKS`
 * @param {string} how.title
 * @param {string} how.left the small line at the bottom, and `right` and `credit` beside and below it
 * @param {'high' | 'built'} [how.by] what the colours of the houses mean
 * @param {string[]} [how.labels] what stands beside the six colours
 * @param {boolean} [how.empty] leaves the houses out
 */
export function draw(canvas, sheet, {look, title, left, right, credit, by = 'high', labels = [], empty = false, room = title.trim() ? place(sheet, title) : null}) {
	const {width, height} = canvas.canvas;
	const {shapes, metre} = sheet;
	const paint = (name, colour) => { if (shapes[name]) { canvas.fillStyle = colour; canvas.fill(shapes[name]); } };
	const ways = strong => {
		for (const [name, metres, least] of WAYS) {
			canvas.strokeStyle = look.ways[name];
			canvas.lineWidth = Math.max(least, metres * metre) * (strong ? 1 : 0.8);
			canvas.setLineDash(name === 'rail' ? [30, 18] : []);
			canvas.stroke(shapes[name]);
		}
		canvas.setLineDash([]);
	};
	canvas.save();
	scale(canvas);
	canvas.lineJoin = 'round';
	canvas.lineCap = 'round';
	canvas.fillStyle = look.ground;
	canvas.fillRect(0, 0, WIDE, HIGH);
	canvas.globalAlpha = look.far;
	paint('green', look.green);
	paint('sand', look.sand);
	paint('water', look.water);
	ways(false);
	canvas.globalAlpha = 1;
	canvas.save();
	canvas.clip(shapes.edge);
	paint('edge', look.ground);
	paint('edge', look.inside);
	paint('green', look.green);
	paint('sand', look.sand);
	paint('water', look.water);
	ways(true);
	canvas.restore();
	if (!empty) { for (const [step, path] of sheet.steps(by)) { fillHouses(canvas, path, look, by, step); } }
	// The map fades towards the small lines at the bottom, so that they stay easy to read.
	const fade = canvas.createLinearGradient(0, HIGH - 1250, 0, HIGH - 520);
	fade.addColorStop(0, `${look.ground}00`);
	fade.addColorStop(1, `${look.ground}f0`);
	canvas.fillStyle = fade;
	canvas.fillRect(0, HIGH - 1250, WIDE, 1250);
	canvas.fillStyle = look.title;
	if (room) { set(canvas, title, room); }
	canvas.fillStyle = look.small;
	canvas.textBaseline = 'alphabetic';
	const [from, to, line] = [EDGE.left * SIDE, WIDE - EDGE.right * SIDE, HIGH - 3 * SIDE];
	canvas.font = '500 88px Anybody';
	canvas.fillText(left, from, line);
	canvas.textAlign = 'right';
	canvas.fillText(right, to - 190, line);
	canvas.font = '500 50px Anybody';
	canvas.textAlign = 'left';
	canvas.fillText(credit, from, line + 118);
	if (!empty) { north(canvas, to - 62, line - 30, sheet.turn, look.small); }
	legend(canvas, to, line + 118, look[by], labels, look.small);
	canvas.restore();
	return room;
}

/** From now on one unit is 1/6000 of the poster's width. */
export function scale(canvas) { canvas.setTransform(canvas.canvas.width / WIDE, 0, 0, canvas.canvas.height / HIGH, 0, 0); }

export function fillHouses(canvas, path, look, by, step) {
	canvas.fillStyle = step < 0 ? look.ways.small : look[by][step];
	canvas.fill(path);
}
