import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundleStyles } from './bundle-styles.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const src = path.join(root, 'src');
const components = path.join(src, 'components');
const lib = path.join(src, 'utils');
const dist = path.join(root, 'dev');
const vendor = path.join(dist, 'vendor');
const stylesheet = path.join(src, 'styles', 'main.css');
const posix = value => value.split(path.sep).join('/');
const isTypeScript = value => /\.tsx?$/.test(value);
const isEntry = file => (file === path.join(src, 'index.ts') || file.startsWith(components + path.sep) || file.startsWith(lib + path.sep)) && isTypeScript(file) && !/\.d\.tsx?$/.test(file);
const relativeImport = (from, to) => {
  const value = posix(path.relative(path.dirname(from), to));
  return value.startsWith('.') ? value : './' + value;
};
const outputPath = file => path.join(dist, path.relative(src, file).replace(/\.tsx?$/, '.js'));
const options = { absWorkingDir: root, bundle: true, format: 'esm', platform: 'browser', target: 'esnext', minify: false, sourcemap: false, write: false, tsconfig: path.join(root, 'tsconfig.json'), logLevel: 'info' };
async function snapshot(directory) {
  const files = new Map();
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) for (const item of await snapshot(file)) files.set(...item);
    else if (entry.isFile()) {
      const content = await readFile(file);
      files.set(file, { content, hash: createHash('sha256').update(content).digest('hex') });
    }
  }
  return files;
}
async function compile(file, allEntries) {
  const libraries = new Map();
  const entryPoints = [file];
  const result = await build({ ...options, entryPoints, outbase: src, outdir: dist,
    plugins: [{
      name: 'shared-vendor-imports',
      setup(builder) {
        builder.onResolve({ filter: /.*/ }, async (args) => {
          if (args.kind === 'entry-point' || args.pluginData?.resolving) return;
          if (/^(?:https?:|data:|blob:)/.test(args.path)) {
            return { path: args.path, external: true };
          }
          const resolved = await builder.resolve(args.path, {
            kind: args.kind,
            importer: args.importer,
            resolveDir: args.resolveDir,
            pluginData: { resolving: true },
          });
          if (resolved.errors.length) return { errors: resolved.errors };
          const importerOutput = path.join(dist,
            path.relative(src, args.importer).replace(/\.tsx?$/, '.js'));
          const bare = !args.path.startsWith('.') && !path.isAbsolute(args.path);
          if (bare) {
            let library = libraries.get(args.path);
            if (!library) {
              // Each package entry has its own facade; splitting shares dependencies.
              library = { input: resolved.path, name: 'module-' + createHash('sha256').update(args.path).digest('hex').slice(0, 20) };
              libraries.set(args.path, library);
            } else if (library.input !== resolved.path) {
              throw new Error('Multiple resolutions for package import: ' + args.path);
            }
            return {
              path: relativeImport(importerOutput, path.join(vendor, library.name + '.js')),
              external: true,
            };
          }
          if (resolved.path.startsWith(src + path.sep)) {
            if (isTypeScript(resolved.path) && !allEntries.includes(resolved.path)) {
              return;
            }
            const output = path.join(dist,
              path.relative(src, resolved.path).replace(/\.tsx?$/, '.js'));
            return { path: relativeImport(importerOutput, output), external: true };
          }
          throw new Error('Local import is outside src: ' + args.path);
        });
      },
    }],
  });
  return { libraries, files: result.outputFiles };
}
const libraryKey = libraries => JSON.stringify([...libraries].sort(([a], [b]) => a.localeCompare(b)));
export function createIncrementalBuild() {
  let previous = new Map();
  let componentLibraries = new Map();
  let previousLibraries = new Map();
  let vendorOutputs = new Set();
  let initialized = false;
  return async function rebuild() {
    const current = await snapshot(src);
    const changed = [...current.keys()].filter(file => previous.get(file)?.hash !== current.get(file).hash);
    const removed = [...previous.keys()].filter(file => !current.has(file));
    if (initialized && !changed.length && !removed.length) return false;
    const allEntries = [...current.keys()].filter(isEntry);
    const nextLibraries = new Map(componentLibraries);
    const outputs = [];
    // On structural entry changes, validate all imports against the new entry set.
    const structural = [...changed, ...removed].some(file => isEntry(file) && (!previous.has(file) || !current.has(file)));
    const utilityChanged = [...changed, ...removed].some(file => isTypeScript(file) && !isEntry(file));
    const compileFiles = structural || utilityChanged ? allEntries : changed.filter(isEntry);
    for (const file of compileFiles) {
      const result = await compile(file, allEntries);
      nextLibraries.set(file, result.libraries);
      outputs.push(...result.files);
    }
    for (const file of removed) nextLibraries.delete(file);
    const libraries = new Map();
    for (const imports of nextLibraries.values()) for (const [specifier, library] of imports) {
      if (libraries.has(specifier) && libraries.get(specifier).input !== library.input) throw Error('Conflicting package resolution: ' + specifier);
      libraries.set(specifier, library);
    }
    const vendorChanged = !initialized || libraryKey(libraries) !== libraryKey(previousLibraries);
    let newVendorOutputs = vendorOutputs;
    if (vendorChanged) {
      const result = libraries.size ? await build({ ...options, entryPoints: Object.fromEntries([...libraries.values()].map(({ name, input }) => [name, input])), outdir: vendor, splitting: true, chunkNames: 'chunks/[name]-[hash]' }) : { outputFiles: [] };
      outputs.push(...result.outputFiles);
      newVendorOutputs = new Set(result.outputFiles.map(file => file.path));
    }
    if (!initialized || [...changed, ...removed].some(file => file.endsWith('.css'))) {
      outputs.push(await bundleStyles(root, stylesheet, outputPath(stylesheet)));
    }
    // Compile everything required before changing the last successful output.
    if (!initialized) await rm(dist, { recursive: true, force: true });
    for (const file of changed.filter(file => !isTypeScript(file) && file !== stylesheet)) {
      const destination = path.join(dist, path.relative(src, file));
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, current.get(file).content);
    }
    for (const file of outputs) {
      await mkdir(path.dirname(file.path), { recursive: true });
      await writeFile(file.path, file.contents);
    }
    for (const file of removed) if (!isTypeScript(file) || isEntry(file)) await rm(outputPath(file), { force: true });
    if (vendorChanged) for (const file of vendorOutputs) if (!newVendorOutputs.has(file)) await rm(file, { force: true });
    previous = current;
    componentLibraries = nextLibraries;
    previousLibraries = libraries;
    vendorOutputs = newVendorOutputs;
    initialized = true;
    console.log('Updated ' + compileFiles.length + ' source modules, ' + changed.filter(file => !isTypeScript(file)).length + ' static files; vendor ' + (vendorChanged ? 'rebuilt' : 'unchanged') + '.');
    return true;
  };
}
