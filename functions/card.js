// Shared card links (/card?c=...): serves the normal page, with the card's own preview picture
// and title in its tags, so WhatsApp and others show it as a big tappable preview.
// Only these links run code; the homepage stays a plain file.
import { readCard } from './og.js';

const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const c = url.searchParams.get('c');
  if (!c) return Response.redirect(url.origin + '/', 302);
  const res = await context.env.ASSETS.fetch(new URL('/', url));

  const d = readCard(c);
  const title = `${d.from || 'Someone'} sent you a Christmas card!`;
  const desc = d.to ? `Dear ${d.to}, tap to open your Merry Christmas card.` : 'Tap to open your Merry Christmas card.';
  const img = `${url.origin}/og?c=${encodeURIComponent(c)}`;
  const tags = [
    `<meta property="og:image" content="${attr(img)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:type" content="image/png">`,
    `<meta property="og:url" content="${attr(url.href)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:image" content="${attr(img)}">`
  ].join('');

  return new HTMLRewriter()
    .on('meta[property="og:title"]', { element(e) { e.setAttribute('content', title); } })
    .on('meta[property="og:description"]', { element(e) { e.setAttribute('content', desc); } })
    .on('head', { element(e) { e.append(tags, { html: true }); } })
    .transform(res);
}
