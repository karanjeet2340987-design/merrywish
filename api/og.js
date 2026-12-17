// Draws the WhatsApp / social preview picture for one card: /og?c=<card code>
import { ImageResponse } from '@vercel/og';
import { THEMES, readCard, cut } from '../lib/card.js';

// Runs as a Node.js function: the picture library is too big for the free plan's 1 MB Edge limit.

// Small element builder (the image library takes element objects; text is shown as plain text, never as HTML).
const h = (style, ...children) => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children: children.filter(c => c !== null && c !== '') }
});

const FONT_BASE = 'https://cdn.jsdelivr.net/npm/@fontsource';
let fontCache = null;
async function loadFonts(base) {
  if (fontCache) return fontCache;
  const get = async p => {
    const r = await fetch(base + p);
    if (!r.ok) throw new Error('font ' + p + ' ' + r.status);
    return r.arrayBuffer();
  };
  const [gv, o4, o6, dv] = await Promise.all([
    get('/great-vibes@5/files/great-vibes-latin-400-normal.woff'),
    get('/outfit@5/files/outfit-latin-400-normal.woff'),
    get('/outfit@5/files/outfit-latin-600-normal.woff'),
    get('/noto-sans-devanagari@5/files/noto-sans-devanagari-devanagari-400-normal.woff').catch(() => null) // Hindi letters
  ]);
  const fonts = [
    { name: 'Great Vibes', data: gv, weight: 400, style: 'normal' },
    { name: 'Outfit', data: o4, weight: 400, style: 'normal' },
    { name: 'Outfit', data: o6, weight: 600, style: 'normal' }
  ];
  if (dv) fonts.push({ name: 'Noto Sans Devanagari', data: dv, weight: 400, style: 'normal' });
  fontCache = fonts;
  return fonts;
}

const dot = bg => h({ width: 22, height: 22, borderRadius: 11, background: bg });
const berries = () => h({ gap: 6 }, dot('#e3132a'), dot('#e3132a'), dot('#1f7a3d'));

export async function GET(req) {
  const url = new URL(req.url);
  const d = readCard(url.searchParams.get('c') || '');
  const T = THEMES[d.s];
  const to = d.to ? `Dear ${d.to},` : 'A Christmas card for you';
  const msg = d.msg ? cut(d.msg, 110) : '';
  const from = d.from ? `With love, ${d.from}` : '';

  const tree = h({ width: 1200, height: 630, background: T.bg, padding: 28, fontFamily: 'Outfit, Noto Sans Devanagari' },
    h({ flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: `4px solid ${T.line}`, borderRadius: 24, padding: '20px 60px' },
      h({ width: '100%', justifyContent: 'space-between', marginTop: -6 }, berries(), berries()),
      h({ fontFamily: 'Great Vibes', fontSize: 112, color: T.title, lineHeight: 1, marginTop: -10 }, 'Merry Christmas'),
      h({ fontSize: 44, fontWeight: 600, color: T.sub, marginTop: 14 }, to),
      msg ? h({ textAlign: 'center', justifyContent: 'center', fontSize: 30, color: T.ink, marginTop: 12, maxWidth: 960, lineHeight: 1.3 }, msg) : null,
      from ? h({ fontFamily: 'Great Vibes, Noto Sans Devanagari', fontSize: 54, color: T.title, marginTop: 12 }, from) : null,
      h({ marginTop: 16, background: T.pill, color: T.pillInk, fontSize: 26, fontWeight: 600, padding: '10px 30px', borderRadius: 40 }, 'Tap to open your card')
    )
  );

  try {
    const fonts = await loadFonts(globalThis.__FONT_BASE || FONT_BASE);
    const img = new ImageResponse(tree, { width: 1200, height: 630, fonts });
    const body = await img.arrayBuffer();
    return new Response(body, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400, s-maxage=31536000, immutable'
      }
    });
  } catch (e) {
    return new Response('Preview error: ' + e.message, { status: 500 });
  }
}
