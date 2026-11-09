# Aquamarine

Aquamarine is a set of Web designing patterns, including CSS and Web Components.

## Build

Run `npm install`, then `npm run build` (Node.js). The build targets Chrome 140 and emits unminified browser ESM without source maps.

Each TypeScript file under `src/components` and `src/lib` (excluding declarations) is compiled separately under `dist/components` and `dist/lib`, preserving its relative path. Imports between these modules remain separate rather than being bundled into their consumers. Local TypeScript utilities outside these directories are bundled into the importing module. Bare package imports are rewritten to relative imports into `dist/vendor`; esbuild bundles package entries together with code splitting so shared dependencies are emitted once. Vendor facade filenames are generated automatically.

CSS and other non-TypeScript files under `src` are copied byte-for-byte with the same directory structure. Each successful compilation replaces the previous `dist` output; a compilation failure leaves it intact.

## Development

Run `npm run dev`, then open `http://127.0.0.1:3000`. Set `PORT` to use a different port. The server listens on the local machine only. BrowserSync provides the static server and browser reload client.

Development uses the same compilation settings as the production build, with output under `dev` instead of `dist`. Changes, additions, and deletions anywhere in `src` trigger a debounced full rebuild, including CSS and static files. Builds run sequentially; changes during a build trigger another pass. Browsers refresh automatically after successful builds. Output files are not watched separately, avoiding reloads during output cleanup or copying. Compilation errors are logged, the server responds with 503, and watching continues so corrections rebuild automatically. Stop with Ctrl+C.

## Incremental development

Run `npm run dev:incremental` to use the optional incremental server at `http://127.0.0.1:3000` (or set `PORT`). The original `npm run dev` remains available. Both servers write to `dev`; run only one at a time.

The first build is full. Subsequent source changes are detected by content hashes: changed component and lib modules are compiled, and changes to local TypeScript utilities trigger recompilation of all modules that may bundle them; only changed static files are copied. Unchanged outputs are not rewritten. Added or deleted component or lib modules trigger validation and compilation of all remaining modules so local imports cannot silently become invalid. Deleted source files remove their outputs.

Vendor facade names are stable hashes of package specifiers. Shared vendor bundles are rebuilt only when the package import set or its resolved paths change. A failed compilation preserves previous outputs and retries on the next source event. BrowserSync reloads after successful updates. The watcher scans source contents to detect changes; it does not use persistent esbuild contexts. Restart the server after changing dependencies, tsconfig, or build scripts.
