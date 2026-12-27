/** Reads the poster file of a neighbourhood: streets, water, green and houses, in steps of 1/6000 of the poster's width. */

/** Which of the colours a value gets: the number of limits it has reached. */
export const step = (value, limits) => limits.filter(limit => value >= limit).length;

/** Nothing else is ever loaded: a file in the folder of a city, or a map on Imagera's CDN. */
const OURS = /^(?:(?:(?:\.\.\/)?data|\/labs\/every-roof\/[0-9a-f]{8})\/[a-z0-9-]+\/[a-z0-9-]+\.(?:bin|json)|https:\/\/cdn\.imagera\.ai\/samples\/labs\/every-roof\/[0-9a-f]{12}\.bin)$/;

async function get(address) {
	if (!OURS.test(address)) { throw new Error(`${address} is not one of our files`); }
	const answer = await fetch(address);
	if (!answer.ok) { throw new Error(`${address}: ${answer.status}`); }
	return answer;
}

export const list = async address => (await get(address)).json();

export async function open(address) {
	const answer = await get(address);
	const raw = await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
	const long = new DataView(raw).getUint32(0, true);
	const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long)));
	const numbers = new Int16Array(raw, 4 + long);
	/** Adds the shape that starts at `i` to a path. */
	const trace = (path, i, closed) => {
		const points = numbers[i];
		let x = numbers[i + 1];
		let y = numbers[i + 2];
		path.moveTo(x, y);
		for (let p = 1; p < points; p++) {
			x += numbers[i + 1 + 2 * p];
			y += numbers[i + 2 + 2 * p];
			path.lineTo(x, y);
		}
		if (closed) { path.closePath(); }
	};
	const shapes = {};
	const houses = [];
	let i = 0;
	for (const [name, many] of head.layers) {
		const closed = ['edge', 'water', 'green', 'sand'].includes(name);
		if (name !== 'house') { shapes[name] = new Path2D(); }
		for (let n = 0; n < many; n++) {
			if (name === 'house') {
				houses.push({high: numbers[i++] / 10, built: head.built ? numbers[i++] : 0, at: i});
			} else {
				trace(shapes[name], i, closed);
			}
			i += 1 + 2 * numbers[i];
		}
	}
	/** Puts all houses with the same answer into one path. The lowest answer comes first. */
	const bundle = ask => {
		const paths = new Map();
		for (const house of houses) {
			const key = ask(house);
			if (!paths.has(key)) { paths.set(key, new Path2D()); }
			trace(paths.get(key), house.at, true);
		}
		return new Map([...paths].sort((a, b) => a[0] - b[0]));
	};
	const known = {};
	/** The houses by colour, for `high` or `built`. Houses of an unknown year come under -1. */
	const steps = by => known[by] ??= bundle(house => (by === 'built' && !house.built ? -1 : step(house[by], head.limits[by])));
	return {...head, shapes, bundle, steps};
}
