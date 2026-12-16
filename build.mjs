import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const dev = process.argv.includes('--dev');
const read = path => readFile(path, 'utf8');

async function compile() {
  const bundle = await build({
    entryPoints: ['src/main.js'], bundle: true, minify: !dev,
    format: 'iife', target: 'es2022', write: false, legalComments: 'inline'
  });
  const css = await build({
    entryPoints: ['src/style.css'], bundle: true, minify: !dev, loader: { '.woff2': 'dataurl' },
    write: false, target: 'es2022'
  });
  const licenses = await Promise.all(['three', '@fontsource-variable/fraunces',
    '@fontsource-variable/bricolage-grotesque'].map(pkg => read('node_modules/'+pkg+'/LICENSE')));
  return (await read('src/shell.html'))
    .replace('/*STYLES*/', () => css.outputFiles[0].text)
    .replace('/*GAME*/', () => bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
    .replace('<!--LICENSES-->', () => licenses.join('\n\n'));
}

const page = await compile();
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', page);
console.log('dist/index.html · ' + (Buffer.byteLength(page) / 1024).toFixed(0) + ' KiB, offline');
if (dev) {
  const port = Number(process.env.PORT ?? 5173);
  createServer(async (req, res) => {
    if (req.url.split('?')[0] !== '/' && req.url !== '/index.html') {
      res.writeHead(404).end();
      return;
    }
    try {
      const current = await compile();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(current);
    } catch (error) {
      console.error(error);
      res.writeHead(500).end('Build failed. See terminal.');
    }
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
}
