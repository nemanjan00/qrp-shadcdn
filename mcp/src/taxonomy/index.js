// Block groups, laid out like ReUI's (reui.io/blocks): each block category
// belongs to one group. The category names are ReUI's (qrp-shadcdn's own
// blocks cover every ReUI category, two each); shadcn's ported blocks keep
// their own categories and join the group that fits.

const GROUPS = {
	"ai-agents": ["agent-activity", "ai-chat", "ai-usage"],
	"application": ["app-shell", "auth", "authentication", "calendar", "card", "dashboard", "dialog", "empty-state", "event-calendar", "flow", "form", "gantt", "kanban-board", "list", "navbar", "onboarding", "profile", "rich-text-editor", "schedule", "settings", "sheet", "sidebar", "stats", "timeline", "whiteboard", "wizard"],
	"chart": ["chart", "charts"],
	"data-grid": ["data-grid-advanced", "data-grid-base", "data-grid-columns", "data-grid-drag-drop", "data-grid-editing", "data-grid-expansion", "data-grid-filtering", "data-grid-grouping", "data-grid-virtualization"],
	"ecommerce": ["category-card", "checkout", "comparison", "coupon", "filter-sidebar", "product-card", "product-detail", "product-grid", "receipt", "review", "shop-hero", "shopping-cart", "wishlist"],
	"marketing": ["blog", "compare", "contact", "cta", "faq", "hero", "how-it-works", "pricing"],
	"solutions": ["solution-agents", "solution-ai-ops", "solution-analytics", "solution-billing", "solution-bookings", "solution-crm", "solution-dev-ops", "solution-digital-twin", "solution-files", "solution-inventory", "solution-map", "solution-travel", "solution-users"]
};

const GROUP_DESCRIPTIONS = {
	"ai-agents": "Agent consoles, AI chat and token usage.",
	"application": "App screens: shells and sidebars, auth, dashboards, settings, forms, boards, calendars and schedules.",
	"chart": "Area, bar, line, pie, radar and radial charts (shadcn's chart blocks).",
	"data-grid": "Data grid pages: sorting, filtering, editing, grouping, drag and drop, virtualization.",
	"ecommerce": "Shop pages: product cards and grids, cart, checkout, wishlist, reviews.",
	"marketing": "Landing sections: hero, pricing, FAQ, CTA, blog, contact.",
	"solutions": "Whole vertical screens: CRM, billing, bookings, inventory, DevOps, maps."
};

/** The group of a block category, or "other". */
const groupOf = (category, groups) => {
	const table = groups || GROUPS;
	const found = Object.keys(table).find((group) => table[group].includes(category));
	return found || "other";
};

export default {
	GROUPS,
	GROUP_DESCRIPTIONS,
	groupOf
};
