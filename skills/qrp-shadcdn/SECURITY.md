# Security

Report a vulnerability in this skill or the MCP server privately, through GitHub's [private vulnerability reporting](https://github.com/nemanjan00/qrp-shadcdn/security/advisories/new), not in a public issue. Include the agent you use, the file and the steps to reproduce it. Only the latest version on `master` is supported.

The MCP server runs locally over stdio. It reads files only under the folder a tool call names (`get_project_context`, `validate_usage` with `cwd` or `files`), fetches registry JSON and thumbnails only from the URLs it was started with, and never writes files. The `install` command writes `.mcp.json` and `.claude/skills/qrp-shadcdn/` in the project, and touches the home directory only with `--global`.
