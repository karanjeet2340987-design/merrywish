// The WhatsApp preview picture for one card: /og?c=<card code>. Same drawing code as the Vercel version.
import { GET } from '../../api/og.js';

export default async (req) => {
  const res = await GET(req);
  if (res.status !== 200) return res;
  const body = await res.arrayBuffer();
  // keep each picture in Netlify's cache for a year, so it is drawn only once
  return new Response(body, {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400', 'Netlify-CDN-Cache-Control': 'public, s-maxage=31536000, immutable' }
  });
};

export const config = { path: '/og' };
