// Text helpers the tools share: tokens for search, edit distance for
// did-you-mean suggestions.

const STOPWORDS = new Set(["a", "an", "and", "the", "of", "for", "with", "to", "in", "on", "by", "or", "my", "me", "i", "page", "ui", "component", "components", "qrp", "shadcn", "using", "use", "build", "make", "create", "show", "some", "that", "this", "it"]);

/** Lower-case word tokens, a trailing plural "s" dropped. */
const tokens = (text) => String(text || "")
	.toLowerCase()
	.replace(/([a-z])([A-Z])/g, "$1 $2")
	.split(/[^a-z0-9]+/)
	.filter((token) => token && !STOPWORDS.has(token))
	.map((token) => (token.length > 3 && token.endsWith("s") && !token.endsWith("ss") ? token.slice(0, -1) : token));

/** Levenshtein distance, case-insensitive. */
const distance = (a, b) => {
	const left = String(a).toLowerCase();
	const right = String(b).toLowerCase();
	const row = Array.from({ length: right.length + 1 }, (_, index) => index);
	Array.from(left).forEach((char, i) => {
		let previous = row[0];
		row[0] = i + 1;
		Array.from(right).forEach((other, j) => {
			const kept = row[j + 1];
			row[j + 1] = Math.min(row[j + 1] + 1, row[j] + 1, previous + (char === other ? 0 : 1));
			previous = kept;
		});
	});
	return row[right.length];
};

/**
 * Up to `limit` candidates close to `name`: same text in another case,
 * a prefix/suffix match, or a small edit distance.
 */
const didYouMean = (name, candidates, limit) => {
	const wanted = String(name);
	const lower = wanted.toLowerCase();
	const max = Math.max(2, Math.floor(wanted.length / 3));
	return candidates
		.map((candidate) => {
			const other = candidate.toLowerCase();
			const contains = other.includes(lower) || lower.includes(other);
			const score = other === lower ? 0 : contains && Math.min(other.length, lower.length) >= 4 ? 1 : distance(wanted, candidate) + 1;
			return { candidate, score };
		})
		.filter((entry) => entry.score <= max + 1)
		.sort((a, b) => a.score - b.score || a.candidate.length - b.candidate.length)
		.slice(0, limit || 3)
		.map((entry) => entry.candidate);
};

export default {
	tokens,
	distance,
	didYouMean
};
