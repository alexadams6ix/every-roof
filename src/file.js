/** Reads the poster file of a neighbourhood: streets, water, green and houses, in steps of 1/6000 of the poster's width. */

/** Heights in metres where a house gets the next colour. */
export const STEPS = [8, 14, 25, 50, 100];

export async function open(address) {
	const answer = await fetch(address);
	if (!answer.ok) { throw new Error(`${address}: ${answer.status}`); }
	const raw = await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
	const long = new DataView(raw).getUint32(0, true);
	const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long)));
	const numbers = new Int16Array(raw, 4 + long);
	const shapes = {};
	let i = 0;
	for (const [name, many] of head.layers) {
		const houses = name === 'house';
		const closed = houses || name === 'edge' || name === 'water' || name === 'green';
		const paths = houses ? [...STEPS, 0].map(() => new Path2D()) : [new Path2D()];
		for (let n = 0; n < many; n++) {
			let path = paths[0];
			if (houses) {
				const high = numbers[i++] / 10;
				const step = STEPS.findIndex(limit => high < limit);
				path = paths[step < 0 ? STEPS.length : step];
			}
			const points = numbers[i++];
			let x = numbers[i++];
			let y = numbers[i++];
			path.moveTo(x, y);
			for (let p = 1; p < points; p++) {
				x += numbers[i++];
				y += numbers[i++];
				path.lineTo(x, y);
			}
			if (closed) { path.closePath(); }
		}
		shapes[name] = houses ? paths : paths[0];
	}
	return {...head, shapes};
}
