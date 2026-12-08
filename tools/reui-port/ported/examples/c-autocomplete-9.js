// Ported from ReUI's c-autocomplete-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, untracked, onDispose } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage } from "@nemanjan00/qrp-shadcdn";
import { Autocomplete, AutocompleteContent, AutocompleteInput, AutocompleteItem, AutocompleteList, AutocompleteStatus } from "@nemanjan00/qrp-shadcdn/reui/autocomplete";
import { LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// Base UI's useFilter({ sensitivity: "base" }).contains: case and accents ignored.
const fold = (text) => String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
const contains = (text, query) => fold(text).includes(fold(query));

export default function Pattern() {
	const s = state({
		searchValue: "",
		isLoading: false,
		searchResults: [],
		error: null
	});

	// The useEffect: a debounced search per query, the stale one ignored.
	let cancel = () => {};

	effect(() => {
		const query = s.searchValue;

		untracked(() => {
			cancel();

			if (!query) {
				s.searchResults = [];
				s.isLoading = false;
				cancel = () => {};
				return;
			}

			s.isLoading = true;
			s.error = null;

			let ignore = false;
			const fetchDevelopers = () => searchDevelopers(query, contains)
				.then((results) => {
					if (!ignore) {
						s.searchResults = results;
					}
				}, () => {
					if (!ignore) {
						s.error = "Failed to fetch developers. Please try again.";
						s.searchResults = [];
					}
				})
				.then(() => {
					if (!ignore) {
						s.isLoading = false;
					}
				});
			const timeoutId = setTimeout(fetchDevelopers, 300);

			cancel = () => {
				clearTimeout(timeoutId);
				ignore = true;
			};
		});
	});

	onDispose(() => cancel());

	const status = () => {
		if (s.isLoading) {
			return el("div", {
				class: "flex items-center gap-2"
			}, lucideIcon("loader-circle", LoaderCircle, {
				class: "size-4 animate-spin",
				"aria-hidden": "true"
			}), "Searching developers...");
		}
		if (s.error) {
			return s.error;
		}
		if (s.searchResults.length === 0 && s.searchValue) {
			return `No developers found for "${s.searchValue}"`;
		}
		if (s.searchResults.length > 0) {
			return `${s.searchResults.length} developer${s.searchResults.length === 1 ? "" : "s"} found`;
		}
		return "Start typing to search developers...";
	};
	const shouldRenderPopup = () => s.searchValue !== "";

	return el("div", {
		class: "w-full max-w-xs"
	}, Autocomplete({
		items: () => s.searchResults,
		value: () => s.searchValue,
		onValueChange: value => {
			s.searchValue = value;
		},
		itemToStringValue: item => item.name,
		filter: null
	}, AutocompleteInput({
		placeholder: "e.g. John Smith, React, San Francisco",
		showTrigger: true,
		showClear: true
	}), () => shouldRenderPopup() && AutocompleteContent(AutocompleteStatus(status), AutocompleteList(developer => AutocompleteItem({
		value: developer,
		class: "rounded-lg"
	}, el("div", {
		class: "flex items-center gap-2.5 truncate"
	}, Avatar({
		class: "size-9"
	}, AvatarImage({
		src: developer.avatar,
		alt: developer.name
	}), AvatarFallback(developer.name.split(" ").map(n => n[0]).join(""))), el("div", {
		class: "min-w-0 flex-1"
	}, el("div", {
		class: "truncate font-medium"
	}, developer.name), el("div", {
		class: "text-muted-foreground truncate text-sm"
	}, developer.role, " • ", developer.location))))))));
}

const searchDevelopers = (query, filter) => {
	// Simulate network delay
	return new Promise((resolve) => {
		setTimeout(resolve, Math.random() * 800 + 200);
	}).then(() => {
		// Simulate occasional network errors (2% chance)
		if (Math.random() < 0.02 || query === "error") {
			throw new Error("Network error");
		}
		return topDevelopers.filter(developer => filter(developer.name, query) || filter(developer.role, query) || filter(developer.location, query) || developer.skills.some(skill => filter(skill, query)));
	});
};
const topDevelopers = [{
	id: "1",
	name: "Alex Chen",
	role: "Senior Full-Stack Developer",
	location: "San Francisco, CA",
	skills: ["React", "Node.js", "TypeScript", "AWS", "Docker"],
	experience: 8,
	rating: 4.9,
	avatar: "https://randomuser.me/api/portraits/men/1.jpg"
}, {
	id: "2",
	name: "Sarah Johnson",
	role: "Frontend Architect",
	location: "New York, NY",
	skills: ["Vue.js", "JavaScript", "CSS", "Webpack", "Figma"],
	experience: 10,
	rating: 4.8,
	avatar: "https://randomuser.me/api/portraits/women/2.jpg"
}, {
	id: "3",
	name: "Michael Rodriguez",
	role: "Backend Engineer",
	location: "Austin, TX",
	skills: ["Python", "Django", "PostgreSQL", "Redis", "Kubernetes"],
	experience: 6,
	rating: 4.7,
	avatar: "https://randomuser.me/api/portraits/men/3.jpg"
}, {
	id: "4",
	name: "Emily Wang",
	role: "DevOps Engineer",
	location: "Seattle, WA",
	skills: ["AWS", "Terraform", "Jenkins", "Docker", "Linux"],
	experience: 7,
	rating: 4.9,
	avatar: "https://randomuser.me/api/portraits/women/4.jpg"
}, {
	id: "5",
	name: "David Kim",
	role: "Mobile Developer",
	location: "Los Angeles, CA",
	skills: ["React Native", "Swift", "Kotlin", "Firebase", "GraphQL"],
	experience: 5,
	rating: 4.6,
	avatar: "https://randomuser.me/api/portraits/men/5.jpg"
}, {
	id: "6",
	name: "Lisa Thompson",
	role: "Data Engineer",
	location: "Boston, MA",
	skills: ["Python", "Spark", "Airflow", "Snowflake", "dbt"],
	experience: 9,
	rating: 4.8,
	avatar: "https://randomuser.me/api/portraits/women/6.jpg"
}, {
	id: "7",
	name: "James Wilson",
	role: "Cloud Solutions Architect",
	location: "Chicago, IL",
	skills: ["AWS", "Azure", "Terraform", "Kubernetes", "Microservices"],
	experience: 12,
	rating: 4.9,
	avatar: "https://randomuser.me/api/portraits/men/7.jpg"
}, {
	id: "8",
	name: "Maria Garcia",
	role: "UI/UX Developer",
	location: "Miami, FL",
	skills: ["React", "Figma", "CSS-in-JS", "Storybook", "Accessibility"],
	experience: 4,
	rating: 4.5,
	avatar: "https://randomuser.me/api/portraits/women/8.jpg"
}, {
	id: "9",
	name: "Robert Taylor",
	role: "Machine Learning Engineer",
	location: "Denver, CO",
	skills: ["Python", "TensorFlow", "PyTorch", "MLOps", "Docker"],
	experience: 6,
	rating: 4.7,
	avatar: "https://randomuser.me/api/portraits/men/9.jpg"
}, {
	id: "10",
	name: "Jennifer Lee",
	role: "Blockchain Developer",
	location: "San Diego, CA",
	skills: ["Solidity", "Web3.js", "Ethereum", "Smart Contracts", "Rust"],
	experience: 5,
	rating: 4.6,
	avatar: "https://randomuser.me/api/portraits/women/10.jpg"
}, {
	id: "11",
	name: "Christopher Brown",
	role: "Security Engineer",
	location: "Portland, OR",
	skills: ["Cybersecurity", "Penetration Testing", "OWASP", "SIEM", "Python"],
	experience: 8,
	rating: 4.8,
	avatar: "https://randomuser.me/api/portraits/men/11.jpg"
}, {
	id: "12",
	name: "Amanda Davis",
	role: "Game Developer",
	location: "Orlando, FL",
	skills: ["Unity", "C#", "Unreal Engine", "3D Modeling", "VR/AR"],
	experience: 7,
	rating: 4.7,
	avatar: "https://randomuser.me/api/portraits/women/12.jpg"
}, {
	id: "13",
	name: "Kevin Zhang",
	role: "AI Research Engineer",
	location: "Palo Alto, CA",
	skills: ["Python", "PyTorch", "Transformers", "NLP", "Computer Vision"],
	experience: 6,
	rating: 4.9,
	avatar: "https://randomuser.me/api/portraits/men/13.jpg"
}, {
	id: "14",
	name: "Rachel Green",
	role: "QA Automation Engineer",
	location: "Phoenix, AZ",
	skills: ["Selenium", "Cypress", "Jest", "Python", "Test Automation"],
	experience: 5,
	rating: 4.6,
	avatar: "https://randomuser.me/api/portraits/women/14.jpg"
}, {
	id: "15",
	name: "Daniel Martinez",
	role: "System Administrator",
	location: "Dallas, TX",
	skills: ["Linux", "Windows Server", "Active Directory", "PowerShell", "VMware"],
	experience: 10,
	rating: 4.8,
	avatar: "https://randomuser.me/api/portraits/men/15.jpg"
}, {
	id: "16",
	name: "Sophie Anderson",
	role: "Product Manager",
	location: "San Jose, CA",
	skills: ["Product Strategy", "Agile", "Analytics", "User Research", "Figma"],
	experience: 8,
	rating: 4.7,
	avatar: "https://randomuser.me/api/portraits/women/16.jpg"
}, {
	id: "17",
	name: "Mark Thompson",
	role: "Database Administrator",
	location: "Atlanta, GA",
	skills: ["PostgreSQL", "MySQL", "MongoDB", "Redis", "Performance Tuning"],
	experience: 11,
	rating: 4.9,
	avatar: "https://randomuser.me/api/portraits/men/17.jpg"
}, {
	id: "18",
	name: "Jessica White",
	role: "Technical Writer",
	location: "Raleigh, NC",
	skills: ["Technical Writing", "Markdown", "API Documentation", "Git", "Confluence"],
	experience: 6,
	rating: 4.5,
	avatar: "https://randomuser.me/api/portraits/women/18.jpg"
}, {
	id: "19",
	name: "Andrew Clark",
	role: "Site Reliability Engineer",
	location: "Nashville, TN",
	skills: ["Monitoring", "Incident Response", "Python", "Terraform", "Kubernetes"],
	experience: 7,
	rating: 4.8,
	avatar: "https://randomuser.me/api/portraits/men/19.jpg"
}, {
	id: "20",
	name: "Nicole Taylor",
	role: "Frontend Developer",
	location: "Minneapolis, MN",
	skills: ["Angular", "TypeScript", "RxJS", "SCSS", "Jest"],
	experience: 4,
	rating: 4.6,
	avatar: "https://randomuser.me/api/portraits/women/20.jpg"
}, {
	id: "21",
	name: "Ryan Murphy",
	role: "Backend Developer",
	location: "Kansas City, MO",
	skills: ["Java", "Spring Boot", "Microservices", "MongoDB", "Docker"],
	experience: 6,
	rating: 4.7,
	avatar: "https://randomuser.me/api/portraits/men/21.jpg"
}, {
	id: "22",
	name: "Stephanie Lewis",
	role: "Full-Stack Developer",
	location: "Salt Lake City, UT",
	skills: ["React", "Node.js", "GraphQL", "PostgreSQL", "AWS"],
	experience: 5,
	rating: 4.6,
	avatar: "https://randomuser.me/api/portraits/women/22.jpg"
}, {
	id: "23",
	name: "Brandon Wright",
	role: "Cloud Engineer",
	location: "Las Vegas, NV",
	skills: ["AWS", "Terraform", "Docker", "Kubernetes", "Python"],
	experience: 8,
	rating: 4.8,
	avatar: "https://randomuser.me/api/portraits/men/23.jpg"
}, {
	id: "24",
	name: "Ashley Hall",
	role: "DevOps Engineer",
	location: "Columbus, OH",
	skills: ["CI/CD", "Jenkins", "GitLab", "Docker", "AWS"],
	experience: 6,
	rating: 4.7,
	avatar: "https://randomuser.me/api/portraits/women/24.jpg"
}, {
	id: "25",
	name: "Tyler Young",
	role: "Mobile App Developer",
	location: "Tampa, FL",
	skills: ["Flutter", "Dart", "Firebase", "REST APIs", "Git"],
	experience: 4,
	rating: 4.5,
	avatar: "https://randomuser.me/api/portraits/men/25.jpg"
}];
