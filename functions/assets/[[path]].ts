import { isHeldImage } from '../../src/publication';

export const onRequest: PagesFunction = async context => {
  const path = decodeURIComponent(new URL(context.request.url).pathname);
  if (!isHeldImage(path)) return context.next();
  return new Response(null, {
    status: 404,
    headers: { 'Cache-Control': 'no-store' },
  });
};
