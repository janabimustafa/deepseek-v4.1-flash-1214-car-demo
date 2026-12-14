import { build } from 'esbuild';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dev = process.argv.includes('--dev');

const result = await build({
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true,
  format: 'iife',
  target: ['chrome100', 'safari15', 'firefox100'],
  minify: !dev,
  write: false,
  legalComments: 'none',
  loader: { '.woff2': 'dataurl', '.woff': 'dataurl' },
  logLevel: 'info',
});

const js = result.outputFiles[0].text;
let css = await fs.readFile(path.join(root, 'src/styles.css'), 'utf8');
css = css.replace(/url\(["']?fonts\/([^"')]+)["']?\)/g, (m, name) => {
  const p = path.join(root, 'src/fonts', name);
  const b64 = fsSync.readFileSync(p).toString('base64');
  return `url(data:font/woff2;base64,${b64})`;
});
const template = await fs.readFile(path.join(root, 'src/template.html'), 'utf8');
const html = template.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js.replace(/<\/script>/g, '<\\/script>'));
const outPath = path.join(root, 'vesper-gt.html');
await fs.writeFile(outPath, html);
console.log(`wrote ${outPath} (${(html.length / 1024).toFixed(0)} kB)`);
