import type { NextConfig } from 'next';
import path from 'node:path';
const config: NextConfig = {
  turbopack: { root: path.resolve(import.meta.dirname) }, devIndicators: false, poweredByHeader: false,
  // Copie privée de la page d'accueil, voir scripts/copier-page.mjs.
  redirects: async () => [{ source: '/accueil', destination: '/accueil/index.html', permanent: false }],
  headers: async () => [{ source: '/accueil/:f*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }],
};
export default config;
