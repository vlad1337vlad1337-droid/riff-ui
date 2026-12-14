# Connect Riff UI to your coding assistant

Give your editor access to the Riff UI catalog through five read-only tools. With the hosted server you can start without downloading the library, installing Node.js or signing in to Riff UI.

| Connection | Value |
| --- | --- |
| Name | `riff-ui` |
| Transport | Streamable HTTP |
| URL | `https://riffui.com/mcp` |
| Authentication | None |

[Codex](#codex) · [Claude Code](#claude-code) · [Cursor](#cursor) · [VS Code](#vs-code) · [Antigravity](#antigravity) · [Try it](#try-it) · [Privacy](#privacy) · [Offline setup](#offline-setup)

## Connect an editor

Choose one method for your editor. If you already have a server called `riff-ui`, update that entry. When merging JSON, keep your other servers and settings.

### Codex

[Open setup for Codex](https://riffui.com/connect/?client=codex) or run these commands with the [Codex CLI](https://developers.openai.com/codex/mcp/).

```sh
codex mcp add riff-ui --url https://riffui.com/mcp
codex mcp list
```

For manual setup, add the following section to `~/.codex/config.toml` or to the project’s `.codex/config.toml`.

```toml
[mcp_servers.riff-ui]
url = "https://riffui.com/mcp"
```

### Claude Code

[Open setup for Claude Code](https://riffui.com/connect/?client=claude) or use the [Claude Code CLI](https://code.claude.com/docs/en/mcp). User scope makes the server available across your projects.

```sh
claude mcp add --transport http --scope user riff-ui https://riffui.com/mcp
claude mcp list
```

For a shared project configuration, add this entry to `.mcp.json` in the project root.

```json
{
  "mcpServers": {
    "riff-ui": { "type": "http", "url": "https://riffui.com/mcp" }
  }
}
```

### Cursor

[Open setup for Cursor](https://riffui.com/connect/?client=cursor), choose **Open in Cursor** and confirm the server URL in the editor.

For [manual setup](https://cursor.com/docs/context/mcp), use `.cursor/mcp.json` in the project or `~/.cursor/mcp.json` for all your local projects.

```json
{
  "mcpServers": {
    "riff-ui": { "url": "https://riffui.com/mcp" }
  }
}
```

### VS Code

[Open setup for VS Code](https://riffui.com/connect/?client=vscode) to review the server in the editor. Choose the configuration that matches your [VS Code MCP client](https://code.visualstudio.com/docs/agents/reference/mcp-configuration).

**Native Copilot** reads `.mcp.json` at the workspace root or `~/.copilot/mcp-config.json` for your user account. The tools filter below enables all tools advertised by this server.

```json
{
  "mcpServers": {
    "riff-ui": {
      "type": "http",
      "url": "https://riffui.com/mcp",
      "tools": ["*"]
    }
  }
}
```

**Editor-managed MCP** uses `.vscode/mcp.json` or your profile’s `mcp.json`.

```json
{
  "servers": {
    "riff-ui": { "type": "http", "url": "https://riffui.com/mcp" }
  }
}
```

### Antigravity

[Open setup for Antigravity](https://riffui.com/connect/?client=antigravity) or use the [Antigravity CLI](https://antigravity.google/docs/mcp/?tab=cli).

```sh
agy mcp add --type http riff-ui https://riffui.com/mcp
agy mcp list
```

For manual setup, use `~/.gemini/config/mcp_config.json` globally or `.agents/mcp_config.json` within a workspace.

```json
{
  "mcpServers": {
    "riff-ui": { "serverUrl": "https://riffui.com/mcp" }
  }
}
```

## Try it

Reload your client’s MCP configuration, check that `riff-ui` is enabled and ask your assistant to make a read-only test call.

> Use Riff UI’s search_components tool to find “glass dock”. Call get_component for GlassDock and show the required props. Leave my files unchanged.

You should see a result for [GlassDock](https://riffui.com/components/glass-dock/) and its [props](https://riffui.com/code/GlassDock.md). Then try a complete screen.

> Read the SupportChat screen with get_resource and list the native files it imports. Explain which callbacks need a backend.

## Tool reference

| Tool | Example arguments | Result |
| --- | --- | --- |
| `search_components` | `{"query":"glass dock","limit":3}` | Ranked names, categories and summaries |
| `get_component` | `{"name":"GlassDock"}` | Markdown with props, usage and an example |
| `get_source` | `{"name":"GlassDock"}` | Complete [TSX source](../native/GlassDock.tsx) with its MIT notice |
| `list_resources` | `{}` | IDs, titles and paths of guides and screens |
| `get_resource` | `{"id":"SupportChat"}` | Text of the [selected screen](../examples/SupportChat.tsx) or guide |

Search accepts an optional `category` from the [catalog](../CATALOG.md) and a `limit` from 1 to 50. The default is 12. Try `telegram login`, `bottom sheet` or `GlassDock.tsx`. Use the exact name from the result for source and reference requests.

Examples use local state. Connect your own authentication, payment and messaging services. See the [artwork notes](../NOTICES.md) before adding provider marks.

## Privacy

The hosted service receives the tool request and its arguments, such as a search phrase or component name. Keep private code and credentials out of search queries. The five tools can only read the published library. They have no access to your local workspace, account or favorites.

Riff UI keeps daily aggregate counts of successful calls by tool and, for `get_source` and `get_component`, by component. These counts exclude query text, raw requests, IP addresses and account identifiers. The server uses temporary per-address counters for rate limiting. See the [privacy policy](https://riffui.com/privacy.html).

The [local server](../mcp/riff-mcp.mjs) reads files from the checkout and makes no network requests. Your assistant may have its own tools for making changes and may send results to its model provider. Check the client’s permissions before connecting either server.

## Offline setup

Use the repository server to work with a pinned checkout or keep catalog queries local. You need **Node.js 22.12 or newer**. No package install or site build is required.

### Check the clone

Skip the first two commands if you already have this repository open.

```sh
git clone https://github.com/vlad1337vlad1337-droid/riff-ui.git
cd riff-ui
node --version
node scripts/check-mcp.mjs
```

The check reads all catalog entries and example screens and exercises MCP over standard input and output. It leaves your client settings unchanged.

### Configure local stdio

Run the command for your client from the repository root. Keep the checkout in a stable location that your editor can read. The shell commands below use POSIX syntax. In PowerShell, replace `"$PWD/mcp/riff-mcp.mjs"` with `(Resolve-Path .\mcp\riff-mcp.mjs).Path`.

| Client | Command |
| --- | --- |
| Codex | `codex mcp add riff-ui -- node "$PWD/mcp/riff-mcp.mjs"` |
| Claude Code | `claude mcp add --transport stdio --scope user riff-ui -- node "$PWD/mcp/riff-mcp.mjs"` |
| Cursor | `node mcp/riff-mcp.mjs --config cursor` |
| Antigravity | `node mcp/riff-mcp.mjs --config antigravity` |
| VS Code, editor-managed | `node mcp/riff-mcp.mjs --config vscode` |

The `--config` commands print JSON with absolute paths. Merge the `riff-ui` entry into your selected client file. For native Copilot, place the generated `command` and `args` under `mcpServers.riff-ui` with `"type": "stdio"` and `"tools": ["*"]`. For a remote workspace, run the command on the machine that starts the server. Keep machine-specific paths out of shared configuration.

**Prefer the [downloadable kit](https://riffui.com/riff-ai.zip)?** Extract the archive and use `riff-mcp.mjs` at its root. The kit includes its own catalog, assets, setup notes and examples. See [AGENTS.md](https://riffui.com/AGENTS.md) for kit-specific commands.

## Troubleshooting

- **An HTTP 405 appears in a browser.** The MCP URL accepts client requests over HTTP POST. For a human-readable page, open the [connection guide](https://riffui.com/connect/) or [catalog](https://riffui.com/components/).
- **The editor does not open from the site.** Use the manual configuration for your client above, then reload the editor’s MCP settings.
- **No tools appear.** Check the transport, server name, URL, workspace scope and client permissions. For a local process, verify that Node can read the entire checkout and that the script path is absolute.
- **The local process is silent.** A stdio server waits for a client to send requests. Let the client start it. Wrapper scripts that write banners to standard output interfere with JSON-RPC.
- **A component is missing.** Search with a shorter query and remove the category filter. Check the selected checkout or kit version. Restart the local server after switching branches or updating the clone.
