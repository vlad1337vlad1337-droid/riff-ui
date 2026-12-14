# Use Riff UI with a coding assistant

[The local MCP server](../mcp/riff-mcp.mjs) lets an assistant search the library and read the actual files from this checkout. It runs with **Node.js 22.12 or newer**. You can use it in a fresh clone without installing packages, building the site or creating an account.

[Codex](#codex) · [Claude Code](#claude-code) · [Cursor](#cursor) · [Antigravity](#antigravity) · [VS Code](#vs-code) · [Tool reference](#tool-reference)

## Check the clone

Skip the first two commands if you already have this repository open.

```sh
git clone https://github.com/vlad1337vlad1337-droid/riff-ui.git
cd riff-ui
node --version
node scripts/check-mcp.mjs
```

The check reads all catalog entries and example screens and runs requests through a local child process. A successful run prints the verified counts. It does not configure an editor.

You can also run `node mcp/riff-mcp.mjs` directly. An empty prompt is normal. The server waits for one JSON-RPC message per line on standard input. Stop it with Ctrl+C before connecting a client. The client will start its own process.

## Connect a client

Keep the clone in a stable location that the client can read. Run the commands from the **repository root**. The first two examples use a POSIX shell. For a Windows PowerShell path, replace `"$PWD/mcp/riff-mcp.mjs"` with `(Resolve-Path .\mcp\riff-mcp.mjs).Path`.

### Codex

Register the server with the [Codex CLI](https://developers.openai.com/codex/mcp/).

```sh
codex mcp add riff-ui -- node "$PWD/mcp/riff-mcp.mjs"
codex mcp list
```

### Claude Code

This [Claude Code command](https://code.claude.com/docs/en/mcp) uses user scope so the library is available when you work in a separate app repository.

```sh
claude mcp add --transport stdio --scope user riff-ui -- node "$PWD/mcp/riff-mcp.mjs"
claude mcp list
```

### Cursor

Generate the JSON for [Cursor](https://cursor.com/guides/coding-agent-mcp).

```sh
node mcp/riff-mcp.mjs --config cursor
```

Merge the `riff-ui` entry under `mcpServers` in your app’s `.cursor/mcp.json` or your personal Cursor MCP configuration. Keep existing server entries.

### Antigravity

Open the [Antigravity MCP configuration](https://antigravity.google/docs/cli/mcp/) for your chosen scope. Merge the generated `riff-ui` entry into `mcpServers` in `mcp_config.json`.

```sh
node mcp/riff-mcp.mjs --config antigravity
```

Both Cursor and Antigravity use this shape. The command prints actual paths on your machine, including the Node executable.

```json
{
  "mcpServers": {
    "riff-ui": {
      "command": "<node executable>",
      "args": ["<path to mcp/riff-mcp.mjs>"]
    }
  }
}
```

### VS Code

For [VS Code’s editor-managed configuration](https://code.visualstudio.com/docs/agents/reference/mcp-configuration), merge the generated entry under `servers` in your profile’s `mcp.json` or your app’s `.vscode/mcp.json`.

```sh
node mcp/riff-mcp.mjs --config vscode
```

```json
{
  "servers": {
    "riff-ui": {
      "type": "stdio",
      "command": "<node executable>",
      "args": ["<path to mcp/riff-mcp.mjs>"]
    }
  }
}
```

The configuration commands only print JSON. Review the paths and keep machine-specific settings out of version control. For a remote workspace, run the command on the machine that starts the server.

## Try it

Reload your client’s MCP configuration and look for the five tools below. If a separate Riff UI download is already configured, keep just one entry named `riff-ui`.

> Use Riff UI to find a Telegram sign-in button. Read its props and source, then show how to connect my existing sign-in handler and disable repeated presses. Keep the MIT notice.

For an entire screen, try this request.

> Read the SupportChat screen and list the native files it imports. Explain which callbacks need a backend before making changes.

## Tool reference

| Tool | Example arguments | Result |
| --- | --- | --- |
| `search_components` | `{"query":"glass dock","limit":3}` | Ranked names, categories and summaries |
| `get_component` | `{"name":"GlassDock"}` | Markdown with props, usage and an example |
| `get_source` | `{"name":"GlassDock"}` | Full [TSX source](../native/GlassDock.tsx) with its license |
| `list_resources` | `{}` | IDs, titles and paths of guides and screens |
| `get_resource` | `{"id":"SupportChat"}` | Exact text of the [selected screen](../examples/SupportChat.tsx) or guide |

Search accepts an optional `category` from the [catalog](../CATALOG.md) and a `limit` from 1 to 50. The default is 12. Try `telegram login`, `вход через телеграм` or `GlassDock.tsx`. Use the exact returned name for source and reference requests.

## What stays local

The server reads a fixed catalog, selected documentation, [components](../native) and [screens](../examples). It has no network client and runs no application code. It does not write into the app. Your assistant can have its own tools for editing files and may send tool results to its model provider. Review the checkout and your client’s settings before enabling a local process.

Examples use local state. Connect your own authentication, payment and messaging services. See the [artwork notes](../NOTICES.md) before adding provider marks.

## Troubleshooting

- **No tools appear.** Run the check again. Confirm the client can start Node, the script path is absolute and the whole clone is available. If Node moved after an upgrade, regenerate the JSON.
- **The server prints a parse error.** Use the bare Node command as the client’s stdio command. Wrapper scripts that write banners to standard output interfere with JSON-RPC.
- **A component is missing.** Search with a shorter query and remove the category filter. Check the current commit’s catalog. Restart the server after changing branches or updating the clone.
- **You prefer the downloadable kit.** Follow the [website instructions](https://riffui.com/connect/). That archive has its own entry point and resource files. The repository server always reads its own checkout.
