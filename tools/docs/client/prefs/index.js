// The visitor's choices, kept across pages: theme, look and package manager.
// Storage can be missing (private windows, blocked site data): every read
// falls back to a default and every write is best effort.

const KEYS = { theme: "qrp-docs-theme", look: "qrp-docs-look", pm: "qrp-docs-pm" };
export const LOOKS = ["new-york", "vega", "nova", "maia", "lyra", "mira", "luma", "sera", "rhea"];
const PMS = ["pnpm", "npm", "yarn", "bun"];

const read = (key) => {
	try {
		return localStorage.getItem(key);
	} catch(error) {
		return null;
	}
};

const write = (key, value) => {
	try {
		localStorage.setItem(key, value);
	} catch(error) {
		// storage unavailable: the choice lasts for this page only
	}
};

const prefs = {
	isDark: () => document.documentElement.classList.contains("dark"),

	setDark: (dark) => {
		document.documentElement.classList.toggle("dark", dark);
		write(KEYS.theme, dark ? "dark" : "light");
	},

	/** The look: `?look=` wins, then the saved one, then new-york. */
	look: () => {
		const fromUrl = new URLSearchParams(location.search).get("look");
		const saved = read(KEYS.look);
		return [fromUrl, saved].find((value) => LOOKS.includes(value)) || "new-york";
	},

	setLook: (look) => {
		if(LOOKS.includes(look)) {
			write(KEYS.look, look);
		}
	},

	/** The registry style a look's sources are served under. */
	styleOf: (look) => (look === "new-york" ? "new-york" : `radix-${look}`),

	pm: () => {
		const saved = read(KEYS.pm);
		return PMS.includes(saved) ? saved : "npm";
	},

	setPm: (pm) => write(KEYS.pm, pm)
};

export default prefs;
