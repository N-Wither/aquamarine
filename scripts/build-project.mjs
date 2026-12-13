import { build } from 'esbuild';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundleStyles } from './bundle-styles.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const src = path.join(root, 'src');
const components = path.join(src, 'components');
const lib = path.join(src, 'utils');
const posix = (value) => value.split(path.sep).join('/');
const isTypeScript = (value) => /\.tsx?$/.test(value);
const relativeImport = (from, to) => {
  const value = posix(path.relative(path.dirname(from), to));
  return value.startsWith('.') ? value : './' + value;
};

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesIn(file));
    else if (entry.isFile()) files.push(file);
  }
  return files;
}

async function vendorNotices(inputs) {
  const packages = new Set();
  for (const input of Object.keys(inputs)) {
    const match = posix(input).match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
    if (match) packages.add(match[1]);
  }

  const notices = [];
  for (const directory of [...packages].sort()) {
    const packageDirectory = path.resolve(root, directory);
    const files = await readdir(packageDirectory);
    const manifest = JSON.parse(await readFile(path.join(packageDirectory, 'package.json'), 'utf8'));
    for (const file of files.filter(file => /^(license|licence|copying|notice|unlicense)(\.|$)/i.test(file)).sort()) {
      const contents = await readFile(path.join(packageDirectory, file), 'utf8');
      notices.push(`# ${manifest.name}@${manifest.version} — ${file}\n\n${contents.trimEnd()}`);
    }
  }
  return notices.join('\n\n') + '\n';
}

export async function buildProject(output = 'dist', sourcemap = false) {
  if (!['dist', 'dev'].includes(output)) throw new Error('Unsupported output directory: ' + output);
  const dist = path.join(root, output);
  const vendor = path.join(dist, 'vendor');
  const stylesheet = path.join(src, 'styles', 'main.css');
  const sourceFiles = await filesIn(src);
  const entryPoints = sourceFiles.filter((file) =>
    (file === path.join(src, 'index.ts') || file.startsWith(components + path.sep) || file.startsWith(lib + path.sep)) &&
    isTypeScript(file) && !/\.d\.tsx?$/.test(file));
  const libraries = new Map();
  const options = {
    absWorkingDir: root,
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'esnext',
    minify: false,
    sourcemap,
    write: false,
    tsconfig: path.join(root, 'tsconfig.json'),
    logLevel: 'info',
  };

  const componentBuild = entryPoints.length ? await build({
    ...options,
    entryPoints,
    outbase: src,
    outdir: dist,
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
              library = { input: resolved.path, name: 'module-' + libraries.size };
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
            if (isTypeScript(resolved.path) && !entryPoints.includes(resolved.path)) {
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
  }) : { outputFiles: [] };

  const vendorBuild = libraries.size ? await build({
    ...options,
    entryPoints: Object.fromEntries([...libraries.values()].map(({ name, input }) => [name, input])),
    outdir: vendor,
    metafile: true,
    splitting: true,
    chunkNames: 'chunks/[name]-[hash]',
  }) : { outputFiles: [] };

  const stylesheetOutput = await bundleStyles(root, stylesheet, path.join(dist, 'styles', 'main.css'));
  const notices = vendorBuild.metafile && await vendorNotices(vendorBuild.metafile.inputs);

  // Do not remove the previous build until compilation succeeds.
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  for (const file of sourceFiles.filter((file) => !isTypeScript(file) && file !== stylesheet)) {
    const destination = path.join(dist, path.relative(src, file));
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(file, destination);
  }
  for (const file of [...componentBuild.outputFiles, ...vendorBuild.outputFiles, stylesheetOutput]) {
    await mkdir(path.dirname(file.path), { recursive: true });
    await writeFile(file.path, file.contents);
  }
  if (notices) await writeFile(path.join(vendor, 'THIRD-PARTY-LICENSES.txt'), notices);
  await writeFile(path.join(dist, 'styles', 'css.d.ts'), 'export {};\n');
  console.log('Built ' + entryPoints.length + ' source modules and ' + libraries.size + ' vendor entries into ' + output + '.');
}
