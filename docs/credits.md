---
title: Credits
description: Where qrp-shadcdn's components, examples and designs come from, and their licenses.
---

# Credits

qrp-shadcdn is MIT licensed. Much of it is ported from other MIT projects.
Their authors did the design work; any mistakes in the ports are ours. None of
the projects below endorse or maintain qrp-shadcdn.

## ReUI

Components and examples ported from [ReUI](https://reui.io) by
[Keenthemes](https://keenthemes.com) (MIT). That covers the <!-- stats:primitives -->27<!-- /stats --> primitives in
`@nemanjan00/qrp-shadcdn/reui/<name>` and the <!-- stats:patterns -->1,265<!-- /stats --> examples on the
[Patterns](/patterns/) pages. The layout of this documentation site follows
ReUI's site, which is MIT licensed too. The [Agent Skill](/docs/agent-skills/)
and the [MCP server](/docs/mcp/)'s tool set follow the structure of ReUI's
Agent Skill and MCP server, rewritten for qrp-shadcdn's APIs. ReUI's Pro
blocks, templates and icons are paid and are not part of qrp-shadcdn.

```text
MIT License

Copyright (c) 2025 Keenthemes Inc

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

The notice also ships in the npm package as `reui/LICENSE`.

## shadcn/ui

The stock components, their class strings and the 129 ported blocks come
from [shadcn/ui](https://ui.shadcn.com) by shadcn (MIT, Copyright (c) 2023
shadcn). The looks are taken from shadcn create's and ReUI's registries.

## Icons and fonts

- [Lucide](https://lucide.dev) icons (ISC).
- [Tabler Icons](https://tabler.io/icons) in some shadcn blocks (MIT).
- [Remix Icon](https://remixicon.com) in a few examples (Remix Icon License 1.0).
- Fonts from [Fontsource](https://fontsource.org) (SIL Open Font License).

## qrp

Everything runs on [qrp](https://github.com/nemanjan00/qrp), the reactive core.
