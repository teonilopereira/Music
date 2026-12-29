// Conecta la carpeta media/ con public/media para que `npm run dev` pueda servir tus archivos.
// En Windows usa un "junction", que no necesita permisos de administrador.
// Con --remove lo quita (antes de `npm run build`, para no copiar toda tu música al sitio estático).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mediaDir = path.join(root, 'media');
const linkPath = path.join(root, 'public', 'media');

function removeLink() {
  try {
    const st = fs.lstatSync(linkPath);
    if (st.isSymbolicLink()) fs.unlinkSync(linkPath);
    else if (st.isDirectory() && process.platform === 'win32') fs.rmdirSync(linkPath); // junction
    else console.warn('public/media es una carpeta real: no la toco. Mové tus archivos a media/.');
  } catch {
    /* no existe */
  }
}

if (process.argv.includes('--remove')) {
  removeLink();
} else {
  fs.mkdirSync(mediaDir, { recursive: true });
  removeLink();
  try {
    fs.symlinkSync(mediaDir, linkPath, 'junction');
  } catch (e) {
    console.warn('No pude enlazar media/ con public/media:', e.message);
    console.warn('Podés usar `npm run build` y `npm start`, que no necesitan este enlace.');
  }
}
