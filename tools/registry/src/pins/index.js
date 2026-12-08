// The npm ranges installs get for qrp-shadcdn and qrp, read from the
// repository's package.json when the registry is built: the release being
// built (`^<version>`) and the qrp peer range. Registry items list their
// dependencies as "name@range" for these (the shadcn CLI and the package's
// own installer pass them to the package manager as they are), and a
// template download's package.json depends on the same ranges, so an install
// never resolves an older release than the one the code was written for.

const PACKAGE = "@nemanjan00/qrp-shadcdn";
const QRP = "@nemanjan00/qrp";
// package.json fields a template's range is rewritten in.
const FIELDS = ["dependencies", "devDependencies", "peerDependencies"];

/**
 * The pinned ranges, by package name.
 * @param {object} pkg the repository's package.json
 * @returns {Object<string, string>}
 */
const rangesOf = (pkg) => {
	const peers = pkg.peerDependencies || {};
	const ranges = {};

	if(pkg.version) {
		ranges[PACKAGE] = `^${pkg.version}`;
	}

	if(peers[QRP]) {
		ranges[QRP] = peers[QRP];
	}

	return ranges;
};

/** "name@range" for a pinned bare name; anything else as it is. */
const dependency = (name, ranges) => {
	if(Object.prototype.hasOwnProperty.call(ranges, name)) {
		return `${name}@${ranges[name]}`;
	}

	return name;
};

/** A dependency list with the pinned names pinned. */
const dependencies = (list, ranges) => (list || []).map((name) => dependency(name, ranges));

/**
 * A resolved registry item with its dependencies (and each look's, for the
 * setup item) pinned.
 */
const item = (one, ranges) => {
	const pinned = Object.assign({}, one, { dependencies: dependencies(one.dependencies, ranges) });

	if(one.perLook) {
		pinned.perLook = Object.fromEntries(Object.entries(one.perLook).map(([look, own]) => [look, Object.assign({}, own, { dependencies: dependencies(own.dependencies, ranges) })]));
	}

	return pinned;
};

/**
 * A package.json's text with the pinned packages' ranges replaced where it
 * lists them, in its own indentation.
 * @param {string} text
 * @param {Object<string, string>} ranges
 * @returns {string}
 */
const packageJson = (text, ranges) => {
	const json = JSON.parse(text);
	const indent = (text.match(/^[ \t]+/m) || ["\t"])[0];

	FIELDS.filter((field) => json[field]).forEach((field) => {
		Object.keys(ranges).filter((name) => json[field][name]).forEach((name) => {
			json[field][name] = ranges[name];
		});
	});

	return `${JSON.stringify(json, null, indent)}\n`;
};

const pins = {
	PACKAGE,
	QRP,
	rangesOf,
	dependency,
	dependencies,
	item,
	packageJson
};

export default pins;
