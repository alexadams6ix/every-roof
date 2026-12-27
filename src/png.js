/** Makes a PNG file that knows its size on paper. */
const TABLE = Uint32Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) { c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return c >>> 0; });
const sum = bytes => { let c = 0xffffffff; for (const byte of bytes) { c = TABLE[(c ^ byte) & 255] ^ (c >>> 8); } return (c ^ 0xffffffff) >>> 0; };

/** Adds the note "so many dots per inch" behind the first part of the file. */
export async function withDots(blob, perInch) {
	const note = new Uint8Array(21);
	const view = new DataView(note.buffer);
	const perMetre = Math.round(perInch / 0.0254);
	view.setUint32(0, 9);
	note.set([112, 72, 89, 115], 4);
	view.setUint32(8, perMetre);
	view.setUint32(12, perMetre);
	note[16] = 1;
	view.setUint32(17, sum(note.subarray(4, 17)));
	return new Blob([blob.slice(0, 33), note, blob.slice(33)], {type: 'image/png'});
}
