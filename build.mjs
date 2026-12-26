import { build } from 'esbuild';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

// Videoda yazılan kod uydurma deyil: birbaşa mənbə fayllarından oxunur
const rawSource = {
  name: 'raw', setup(b) {
    b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: a.path.replace('?raw', '').replace('../', ''), namespace: 'raw' }));
    b.onLoad({ filter: /.*/, namespace: 'raw' }, (a) => ({ contents: readFileSync(a.path, 'utf8'), loader: 'text' }));
  },
};
const common = { bundle: true, format: 'esm', minify: true, target: 'chrome120', loader: { '.woff2': 'dataurl' }, logLevel: 'warning' };

if (existsSync('src/main.js')) {
  await build({ ...common, entryPoints: { app: 'src/main.js' }, outdir: 'dist' });
  // Hər şey bir faylda: ikiqat kliklə açılır, server lazım deyil
  const [js, css] = ['dist/app.js', 'dist/app.css'].map((f) => readFileSync(f, 'utf8'));
  const page = readFileSync('src/page.html', 'utf8')
    .replace('/*css*/', () => css)
    .replace('/*js*/', () => js.replaceAll('</script', '<\\/script'));
  writeFileSync('qar-kuresi.html', page);
}
if (existsSync('video/video.js')) await build({ ...common, format: 'iife', loader: { ...common.loader, '.js': 'js' }, plugins: [rawSource], entryPoints: { video: 'video/video.js' }, outdir: 'dist' });
console.log('hazırdır');
