import { watch } from 'node:fs';
import browserSync from 'browser-sync';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createIncrementalBuild } from './incremental-build.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dev');
export async function startDev({ port = Number(process.env.PORT ?? 3000), host = '127.0.0.1' } = {}) {
  const bs = browserSync.create();
  const buildIncrementally = createIncrementalBuild();
  let timer;
  let closed = false;
  let dirty = false;
  let building;
  let lastError;
  const rebuild = () => {
    dirty = true;
    if (!building) {
      building = (async () => {
        while (dirty && !closed) {
          dirty = false;
          try {
            const changed = await buildIncrementally();
            lastError = undefined;
            if (changed && bs.active && !closed && !dirty) bs.reload();
          } catch (error) {
            lastError = error;
            console.error('Build failed; watching for corrections.', error.message);
          }
        }
      })().finally(() => { building = undefined; });
    }
    return building;
  };
  const watcher = watch(path.join(root, 'src'), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 100);
  });
  watcher.on('error', (error) => console.error('Source watcher error:', error));
  const close = async () => {
    closed = true;
    clearTimeout(timer);
    watcher.close();
    await building;
    bs.exit();
  };
  try {
    await rebuild();
    await new Promise((resolve, reject) => {
      bs.init({
        server: {
          baseDir: output,
          middleware: [async (request, response, next) => {
            response.setHeader('Cache-Control', 'no-store');
            await building;
            if (lastError) {
              response.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
              response.end(request.method === 'HEAD' ? undefined : 'Build failed. See the terminal and fix the source.');
              return;
            }
            next();
          }],
        },
        port,
        listen: host,
        host,
        online: false,
        open: false,
        ui: false,
        notify: false,
        ghostMode: false,
        watch: false,
        files: [],
      }, (error) => error ? reject(error) : resolve());
    });
  } catch (error) {
    await close();
    throw error;
  }
  console.log('Watching src; the browser reloads after successful builds.');
  return { browserSync: bs, close };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dev = await startDev();
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => { void dev.close(); });
  }
}
