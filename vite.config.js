import { defineConfig } from 'vite';
import { attach } from './server/node.js';

const rooms = { name: 'runo-rooms', configureServer(s) { attach(s.httpServer); } }; // rooms work during development too
// page links: /admin/players opens the admin page (the rest of the site falls back to index.html by itself)
const pages = { name: 'runo-pages', configureServer(s) { s.middlewares.use((req, _, next) => { const p = req.url.split('?')[0]; if (/^\/admin\/[^.]+$/.test(p) && p !== '/admin/index.html') req.url = '/admin/index.html'; next(); }); } };
// every build gets an id; the page compares it with version.json to notice a newer push
// RUNO Racing: one copy of the picture engine for each road. An import such as './rr/engine.js?road=dhaka' gives every
// file of src/rr it pulls in the same mark, so four roads can live side by side without reloading the page.
const ROAD = /[?&]road=(\w+)/, roads = { name: 'runo-roads', enforce: 'pre',
  async resolveId(id, from) { const r = from && ROAD.exec(from)?.[1]; if (!r || !id.startsWith('.') || /[?]worker/.test(id)) return null; const m = await this.resolve(id, from.split('?')[0], { skipSelf: true }); return m && /\/src\/rr\/[^?]+\.js$/.test(m.id) ? m.id + '?road=' + r : m; },
  transform(code, id) { const r = ROAD.exec(id)?.[1]; return r && /\/lands\/pick\.js/.test(id) ? code.replace('/*road*/null', JSON.stringify(r)) : null; } };
const BUILD = String(Date.now()), version = { name: 'runo-version', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ b: BUILD }) }); } };
export default defineConfig({ define: { __BUILD__: JSON.stringify(BUILD) }, base: process.env.VITE_BASE || '/', plugins: [roads, rooms, pages, version], server: { host: '0.0.0.0', port: 5173 }, build: { chunkSizeWarningLimit: 1200, rollupOptions: { input: { main: 'index.html', admin: 'admin/index.html' } } } });
