// A minimal .zip reader (stored + deflate, no dependencies), the counterpart
// of tools/registry/src/zip: reads the template downloads for
// `npx @nemanjan00/qrp-shadcdn create`.
import zlib from "node:zlib";

const CENTRAL = 0x02014b50;
const END = 0x06054b50;
const LOCAL_HEADER = 30;
const CENTRAL_HEADER = 46;
const END_HEADER = 22;
// The end record sits in the last 22 bytes plus a comment of at most 64 KB.
const MAX_COMMENT = 0xffff;
const STORED = 0;
const DEFLATE = 8;

/** Offset of the end-of-central-directory record, searching back from the end. */
const endOf = (buffer) => {
	const last = buffer.length - END_HEADER;
	const first = Math.max(0, last - MAX_COMMENT);
	const offsets = Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => last - index);
	const found = offsets.find((offset) => buffer.readUInt32LE(offset) === END);
	if(found === undefined) {
		throw new Error("not a zip file (no end of central directory)");
	}
	return found;
};

/** One central-directory record at `offset` → { name, method, size, local, next }. */
const recordAt = (buffer, offset) => {
	if(buffer.readUInt32LE(offset) !== CENTRAL) {
		throw new Error(`corrupt zip (bad central directory record at ${offset})`);
	}
	const nameLength = buffer.readUInt16LE(offset + 28);
	const extraLength = buffer.readUInt16LE(offset + 30);
	const commentLength = buffer.readUInt16LE(offset + 32);
	return {
		method: buffer.readUInt16LE(offset + 10),
		packedSize: buffer.readUInt32LE(offset + 20),
		size: buffer.readUInt32LE(offset + 24),
		local: buffer.readUInt32LE(offset + 42),
		name: buffer.toString("utf8", offset + CENTRAL_HEADER, offset + CENTRAL_HEADER + nameLength),
		next: offset + CENTRAL_HEADER + nameLength + extraLength + commentLength
	};
};

/** The file bytes of a record, read through its local header. */
const dataOf = (buffer, record) => {
	const start = record.local + LOCAL_HEADER + buffer.readUInt16LE(record.local + 26) + buffer.readUInt16LE(record.local + 28);
	const packed = buffer.subarray(start, start + record.packedSize);
	if(record.method === STORED) {
		return Buffer.from(packed);
	}
	if(record.method === DEFLATE) {
		return zlib.inflateRawSync(packed);
	}
	throw new Error(`${record.name}: unsupported compression method ${record.method}`);
};

const unzip = {
	/**
	 * The files in a .zip (folders left out), in archive order.
	 * @param {Buffer} buffer the .zip file
	 * @returns {Array<{name: string, data: Buffer}>} names use "/"
	 */
	read: (buffer) => {
		const end = endOf(buffer);
		const count = buffer.readUInt16LE(end + 10);
		const start = buffer.readUInt32LE(end + 16);
		const records = Array.from({ length: count }).reduce((list) => {
			const offset = list.length ? list[list.length - 1].next : start;
			return list.concat([recordAt(buffer, offset)]);
		}, []);
		return records.filter((record) => !record.name.endsWith("/"))
			.map((record) => ({ name: record.name, data: dataOf(buffer, record) }));
	}
};

export default unzip;
