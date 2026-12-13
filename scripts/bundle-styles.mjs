import { build } from 'esbuild';
import path from 'node:path';

export async function bundleStyles(root, entry, outfile) {
  const result = await build({
    absWorkingDir: root,
    entryPoints: [entry],
    outfile,
    bundle: true,
    target: 'esnext',
    write: false,
    plugins: [{
      name: 'stylesheet-asset-urls',
      setup(builder) {
        // Static assets are already copied to the same layout as src.
        builder.onResolve({ filter: /.*/ }, (args) => {
          if (args.kind !== 'url-token') return;
          if (/^(?:[a-z][a-z\d+.-]*:|\/|#|\?)/i.test(args.path)) {
            return { path: args.path, external: true };
          }
          const asset = path.resolve(args.resolveDir, args.path);
          const relative = path.relative(path.dirname(entry), asset).split(path.sep).join('/');
          return { path: relative, external: true };
        });
      },
    }],
  });
  return result.outputFiles[0];
}
