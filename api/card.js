// Shared card links (/card?c=...): serves the normal page, with the card's own preview picture
// and title in its tags, so WhatsApp and others show it as a big tappable preview.
// Only these links run code; the homepage stays a plain file.
import { readFileSync } from 'node:fs';
import { readCard } from '../lib/card.js';

const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// The page is read from the deployed files (Vercel bundles index.html with this function), never over the network.
let pageCache = null;
const page = () => pageCache || (pageCache = readFileSync(new URL('../index.html', import.meta.url), 'utf8'));

export async function GET(req) {
  const url = new URL(req.url);
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || url.host;
  const origin = `${req.headers.get('x-forwarded-proto') || 'https'}://${host}`;
  const c = url.searchParams.get('c');
  if (!c) return Response.redirect(origin + '/', 302);

  const d = readCard(c);
  const title = `${d.from || 'Someone'} sent you a Christmas card!`;
  const desc = d.to ? `Dear ${d.to}, tap to open your Merry Christmas card.` : 'Tap to open your Merry Christmas card.';
  const img = `${origin}/og?c=${encodeURIComponent(c)}`;
  const link = `${origin}/card?c=${encodeURIComponent(c)}`;

  let html = page()
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${attr(title)}">`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${attr(desc)}">`);
  const tags = [
    `<meta property="og:image" content="${attr(img)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:type" content="image/png">`,
    `<meta property="og:url" content="${attr(link)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:image" content="${attr(img)}">`
  ].join('');
  html = html.replace('</head>', tags + '</head>');

  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=86400' }
  });
}
