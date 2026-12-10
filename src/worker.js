// Point d'entrée du Worker : /api/* → comptes (D1), tout le reste → fichiers statiques du site.
import { onRequest } from '../functions/api/[[route]].js';

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) return onRequest({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
    return env.ASSETS.fetch(request);
  },
};
