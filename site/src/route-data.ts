// Drops Starlight's own favicon link: it applies in both modes and comes last, so it could win over the light and
// dark ones in astro.config.mjs.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  route.head = route.head.filter(({ tag, attrs }) => !(tag === 'link' && attrs?.rel === 'shortcut icon'));
});
