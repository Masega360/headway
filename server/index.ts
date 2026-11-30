// Production-style server: serves the built frontend (dist/) and the mock API on one port.
// Dev uses `npm run dev`, where Vite mounts the same API (see vite.config.ts).
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApi } from './app';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = express();
app.use('/api', createApi());
app.use(express.static(path.join(root, 'dist')));
// `root` keeps the dotfile check to the relative part, so this works even under a hidden folder.
app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: path.join(root, 'dist') }));

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`Headway en http://localhost:${port}`));
