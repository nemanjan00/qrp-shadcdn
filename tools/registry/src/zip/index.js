// A minimal .zip writer (deflate, no dependencies), so the site build can
// pack the template downloads on any host without a `zip` binary.
import zlib from "node:zlib";

const LOCAL = 0x04034b50;
const CENTRAL = 0x02014b50;
const END = 0x06054b50;
const VERSION = 20;
const UTF8_NAMES = 0x0800;
const DEFLATE = 8;
// Fixed timestamp (1980-01-01 00:00, DOS format): the same input gives the same zip.
const DOS_TIME = 0;
const DOS_DATE = (0 << 9) | (1 << 5) | 1;

const CRC_TABLE = Array.from({ length: 256 }, (_, index) => Array.from({ length: 8 })
	.reduce((value) => ((value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1)), index) >>> 0);

const crc32 = (buffer) => {
	if(typeof zlib.crc32 === "function") {
		return zlib.crc32(buffer) >>> 0;
	}
	return (buffer.reduce((crc, byte) => CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;
};

const header = (fields) => {
	const buffer = Buffer.alloc(fields.reduce((size, [bytes]) => size + bytes, 0));
	fields.reduce((offset, [bytes, value]) => {
		if(bytes === 4) {
			buffer.writeUInt32LE(value >>> 0, offset);
		} else {
			buffer.writeUInt16LE(value, offset);
		}
		return offset + bytes;
	}, 0);
	return buffer;
};

const zip = {
	/**
	 * @param {Array<{name: string, data: Buffer|string}>} entries paths use "/"
	 * @returns {Buffer} the .zip file
	 */
	create: (entries) => {
		const records = entries.map((entry) => {
			const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
			return { name: Buffer.from(entry.name), data, packed: zlib.deflateRawSync(data, { level: 9 }), crc: crc32(data) };
		});
		const locals = records.reduce((list, record) => {
			const offset = list.length ? list[list.length - 1].end : 0;
			const head = header([[4, LOCAL], [2, VERSION], [2, UTF8_NAMES], [2, DEFLATE], [2, DOS_TIME], [2, DOS_DATE],
				[4, record.crc], [4, record.packed.length], [4, record.data.length], [2, record.name.length], [2, 0]]);
			const bytes = Buffer.concat([head, record.name, record.packed]);
			return list.concat([{ record, offset, bytes, end: offset + bytes.length }]);
		}, []);
		const centralStart = locals.length ? locals[locals.length - 1].end : 0;
		const central = Buffer.concat(locals.map(({ record, offset }) => Buffer.concat([header([[4, CENTRAL], [2, VERSION], [2, VERSION],
			[2, UTF8_NAMES], [2, DEFLATE], [2, DOS_TIME], [2, DOS_DATE], [4, record.crc], [4, record.packed.length], [4, record.data.length],
			[2, record.name.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), record.name])));
		const end = header([[4, END], [2, 0], [2, 0], [2, records.length], [2, records.length], [4, central.length], [4, centralStart], [2, 0]]);
		return Buffer.concat(locals.map((local) => local.bytes).concat([central, end]));
	}
};

export default zip;
