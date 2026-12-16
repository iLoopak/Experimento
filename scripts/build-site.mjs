import { copyFile, mkdir, readFile, rm } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const out = new URL('site-dist/', root);
const index = await readFile(new URL('index.html', root), 'utf8');
const cards = [...index.matchAll(/<a\b[^>]*\bdata-experiment\s+href="([^"]+)"/g)];
const games = cards.map(([, href]) => {
  if (!/^\.\/[A-Za-z0-9][A-Za-z0-9-]*\.html$/.test(href) || href === './index.html') {
    throw new Error('Odkaz hry musí být samostatné HTML v kořeni: ' + href);
  }
  return href.slice(2);
});
if (!games.length || new Set(games).size !== games.length) throw new Error('Chybí hry nebo se některý odkaz opakuje.');

await rm(out, { recursive: true, force: true });
await mkdir(out);
try {
  for (const name of ['index.html', ...games]) {
    await copyFile(new URL(name, root), new URL(name, out));
  }
} catch (error) {
  await rm(out, { recursive: true, force: true });
  throw error;
}
console.log('Připraveno: ' + ['index.html', ...games].join(', '));
