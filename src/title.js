/** Sets a title in capitals so that it fills a box: the letters get wider or narrower until each line reaches both sides. */

/** The widths that every browser knows by name in a canvas font, in percent. */
const WIDTHS = {50: 'ultra-condensed', 62.5: 'extra-condensed', 75: 'condensed', 87.5: 'semi-condensed', 100: 'normal', 112.5: 'semi-expanded', 125: 'expanded', 150: 'extra-expanded'};
const CAP = 0.675;
const GAP = 0.24;
/** How far a line may be pulled or pressed after the best width is chosen. */
const PULL = 0.09;

const font = (width, size) => `${WIDTHS[width]} 800 ${size}px Anybody`;
const rough = document.createElement('canvas').getContext('2d');

/** The width of a line for a capital height of 1, at each width of the font. */
function widths(line) {
	return Object.keys(WIDTHS).map(Number).sort((a, b) => a - b).map(width => {
		rough.font = font(width, 100);
		return [width, rough.measureText(line).width / (100 * CAP)];
	});
}

/** All ways to put the words on one to four lines. */
function breaks(text) {
	// New lines may start at spaces and at the hyphen of two names, but "Co-op" stays whole.
	const words = text.trim().split(/(?<=-)(?=[^a-z])|\s+/).filter(Boolean).map(word => word.toUpperCase());
	const out = [];
	const most = Math.min(4, words.length);
	const walk = (from, lines) => {
		if (from === words.length) { out.push(lines); return; }
		if (lines.length === most) { return; }
		for (let to = from + 1; to <= words.length; to++) {
			walk(to, [...lines, words.slice(from, to).join(' ').replace(/- /g, '-')]);
		}
	};
	walk(0, []);
	return out;
}

/** The layouts of a text, each with what its lines can reach. */
export function layouts(text) {
	const known = new Map();
	return breaks(text).map(lines => lines.map(line => {
		if (!known.has(line)) { known.set(line, {line, reach: widths(line)}); }
		return known.get(line);
	}));
}

/** The capital height that a layout gets in a box. */
function tall(layout, high) { return high / (layout.length + GAP * (layout.length - 1)); }

/** 0 when the layout can't fill the box, else up to 1. Letters near their normal width look best. */
function suit(layout, wide, high) {
	const cap = tall(layout, high);
	let worst = 1;
	for (const {reach} of layout) {
		const want = wide / cap;
		const least = reach[0][1] * (1 - PULL);
		const most = reach.at(-1)[1] * (1 + PULL);
		if (want < least || want > most) { return 0; }
		const plain = reach.find(([width]) => width === 100)[1];
		worst = Math.min(worst, 1 - 0.45 * Math.abs(Math.log2(want / plain)));
	}
	return Math.max(0.05, worst);
}

/** The table for `bestRoom`: how well the text fills a room of w by h squares. */
export function suits(text, {cols, rows, side}) {
	const all = layouts(text);
	const table = new Float32Array(cols * rows);
	for (let h = 1; h <= rows; h++) {
		for (let w = 1; w <= cols; w++) {
			let best = 0;
			for (const layout of all) { best = Math.max(best, suit(layout, w * side, h * side)); }
			table[(h - 1) * cols + w - 1] = best;
		}
	}
	return table;
}

/** Draws the text into the box. */
export function set(canvas, text, {x, y, w, h}) {
	const layout = layouts(text).map(one => [suit(one, w, h), one]).sort((a, b) => b[0] - a[0])[0]?.[1];
	if (!layout) { return; }
	const cap = tall(layout, h);
	canvas.textBaseline = 'alphabetic';
	canvas.textAlign = 'left';
	layout.forEach(({line, reach}, i) => {
		const want = w / cap;
		const [width] = reach.reduce((a, b) => (Math.abs(b[1] - want) < Math.abs(a[1] - want) ? b : a));
		canvas.save();
		canvas.font = font(width, cap / CAP);
		const seen = canvas.measureText(line);
		const ink = seen.actualBoundingBoxLeft + seen.actualBoundingBoxRight;
		canvas.translate(x, y + cap + i * cap * (1 + GAP));
		canvas.scale(w / ink, 1);
		canvas.fillText(line, seen.actualBoundingBoxLeft, 0);
		canvas.restore();
	});
}
