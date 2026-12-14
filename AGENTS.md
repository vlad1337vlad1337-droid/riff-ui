# Working with the Riff UI library

## Integrate a component

- Find the exact name in [the catalog](CATALOG.md) or via `search_components`. Read the component’s props, its named `Example` and the target app’s theme conventions before editing.
- Copy the individual file from `native/`, preserve its license and use its named export. Connect existing handlers for authentication, purchases, navigation, messages and playback. Treat example state as local sample data.
- For a screen, read [the dependency guide](docs/screens.md) and copy its imports from `native/`. Retain the folder layout or adjust relative paths in the destination.
- Check keyboard and screen reader behavior, small layouts, both themes and reduced motion where applicable. Name the platforms actually tested.

## Maintain this repository

Keep each component standalone. Runtime dependencies are React and React Native. Read [CONTRIBUTING.md](CONTRIBUTING.md) and [the asset notes](NOTICES.md) before adding files.

When a public component changes, synchronize the following files.

- [mcp/catalog.json](mcp/catalog.json) records the exact export name, category and English and Russian summaries.
- [mcp/reference.json](mcp/reference.json) stores a self-contained `usage` snippet and a `props` array. The four strings in each prop row give its name, required or optional status, TypeScript type and description.
- [mcp/search-index.mjs](mcp/search-index.mjs) contains common task terms and spelling aliases. Add a focused search check for new aliases.
- [mcp/library.mjs](mcp/library.mjs) lists the screens and guides available through `get_resource`. Keep that list explicit.

Run `npm run catalog` after component, category or screen changes. It updates [the index](CATALOG.md) and the counts in [the overview](README.md). Run `node scripts/check-mcp.mjs` to verify the generated files and the local server with Node alone. Run `npm test` with the locked development dependencies for the complete library checks.
