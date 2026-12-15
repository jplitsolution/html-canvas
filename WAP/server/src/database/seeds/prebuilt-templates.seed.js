import { readFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(readFileSync(resolve(__dirname, 'prebuilt-templates.json'), 'utf8'));

export const PREBUILT_TEMPLATES = raw.map((t) => ({
  name: t.name,
  data: {
    editor: t.editor || 'grapesjs',
    projectData: t.projectData || {},
    html: t.html || '',
    css: t.css || '',
    description: t.description || '',
    thumbnail: t.thumbnail || '',
  },
}));
