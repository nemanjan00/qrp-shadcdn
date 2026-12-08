// Ported from ReUI's c-pagination-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, cn } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return Pagination(PaginationContent(PaginationItem(PaginationPrevious({
		href: "#",
		class: "rounded-full"
	})), PaginationItem(PaginationLink({
		href: "#",
		class: "rounded-full"
	}, "1")), PaginationItem(PaginationLink({
		href: "#",
		isActive: true,
		class: cn("rounded-full")
	}, "2")), PaginationItem(PaginationLink({
		href: "#",
		class: "rounded-full"
	}, "3")), PaginationItem(PaginationNext({
		href: "#",
		class: "rounded-full"
	}))));
}
