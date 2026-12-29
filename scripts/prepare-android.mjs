// Deja la carpeta out/ lista para la app de Android: saca la biblioteca de la PC
// (library.json, portadas, miniaturas y subtítulos), porque en el teléfono la música
// se agrega desde la app y se guarda en el propio teléfono.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'out');
if (!fs.existsSync(path.join(out, 'index.html'))) {
  console.error('No encontré out/. Corré primero: npm run build');
  process.exit(1);
}
for (const p of ['library.json', 'covers', 'thumbs', 'subs', 'media', 'sw.js']) {
  fs.rmSync(path.join(out, p), { recursive: true, force: true });
}
console.log('out/ listo para Android (sin la biblioteca de la PC).');
