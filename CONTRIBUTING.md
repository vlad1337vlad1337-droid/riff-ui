# Contributing to Riff UI

A small change is easiest to review when it shows the interaction before and after the fix. For a bug report, include the component name, platform, React Native version, steps to reproduce and the behavior you expected. A short video helps with gesture and animation issues. Remove personal data from recordings.

## Check the library

The commands below are for contributors working on this repository. An app that copies one component can use its existing React and React Native dependencies.

Use Node.js 22 and npm from the repository root.

```sh
npm ci --ignore-scripts
npm test
```

[The checks](scripts/check.mjs) verify named exports, local screen imports, license headers, the index and documentation paths. TypeScript then checks the component and screen code in strict mode with React Native types and no browser DOM library.

## Change a component

1. Keep one standalone file in `native/`. Export the component by its file name and include a named `Example` with local state. Preserve the license and category header.
2. Keep runtime imports limited to React and React Native. Pass callbacks and data in props so the host app controls external effects.
3. Check light and dark themes, reduced motion, accessibility labels, small screens and long labels. For a screen example, import its components from `../native/`.
4. For a component or category change, sync the [MCP catalog and reference](AGENTS.md#maintain-this-repository). For a new screen, add its title to [the MCP resource list](mcp/library.mjs) and document its imports in [the screen guide](docs/screens.md).
5. Run `npm run catalog` to rebuild [CATALOG.md](CATALOG.md) and refresh the component, category and screen counts in [README.md](README.md). Include both updated files in your change.
6. Run `npm test` and describe which platforms and interactions you checked. Mention any behavior you could not verify.

Use original artwork or media you have permission to publish. Document credits in [NOTICES.md](NOTICES.md). Please keep private service credentials, proprietary app data and generated build output out of pull requests.
