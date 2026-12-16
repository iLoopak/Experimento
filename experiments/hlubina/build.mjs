import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
process.chdir(here);
const read = path => readFile(path, 'utf8');
const pack = async (entry, options = {}) => (await build({
  absWorkingDir: here, entryPoints: [entry], bundle: true, minify: true, write: false,
  target: 'es2022', legalComments: 'inline', ...options
})).outputFiles[0].text;
const [html, css, js, three, font] = await Promise.all([
  read('src/shell.html'), pack('src/style.css', {loader:{'.woff2':'dataurl'}}),
  pack('src/main.js', {format:'iife'}), read('../../node_modules/three/LICENSE'),
  read('../../node_modules/@fontsource-variable/bricolage-grotesque/LICENSE')
]);
const page = html.replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'))
  .replace('<!--LICENSES-->', () => three + '\n\n' + font);
const output = '../../Hlubina.html';
if (process.argv.includes('--check')) {
  if (await read(output) !== page) throw Error('Hlubina.html neodpovídá zdrojům. Spusť npm run build:hlubina.');
} else {
  await writeFile(output, page);
}
console.log('Hlubina.html · ' + Buffer.byteLength(page) + ' bytes');
