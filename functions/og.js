// Draws the WhatsApp / social preview picture for one card: /og?c=<card code>
import { ImageResponse } from 'workers-og';

const THEMES = {
  classic: { bg: '#a3121f', title: '#f8d77a', ink: '#fff6e8', sub: '#ffe3a8', line: '#e8c063', pill: '#f2c94c', pillInk: '#2a1a00' },
  night:   { bg: '#12305a', title: '#f8d77a', ink: '#ffffff', sub: '#cfe1ff', line: '#5f86bf', pill: '#f2c94c', pillInk: '#2a1a00' },
  green:   { bg: '#0f5131', title: '#f8d77a', ink: '#fff6e8', sub: '#ffe3a8', line: '#c9a440', pill: '#f2c94c', pillInk: '#2a1a00' },
  candy:   { bg: '#fffaf2', title: '#c8182a', ink: '#1f3a2a', sub: '#2b6b43', line: '#d4202f', pill: '#c8182a', pillInk: '#ffffff' }
};

// The image library shows text as written, so instead of escaping, drop the characters that could be read as tags,
// and emoji (no emoji font in the picture).
const clean = s => String(s || '').replace(/[<>]/g, '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
const cut = (s, n) => {
  s = clean(s);
  if (s.length <= n) return s;
  const head = s.slice(0, n - 1), sp = head.lastIndexOf(' ');
  return (sp > n * 0.6 ? head.slice(0, sp) : head).replace(/[\s,.;:!-]+$/, '') + '…';
};

export function readCard(code) {
  try {
    const b = atob(String(code).replace(/-/g, '+').replace(/_/g, '/'));
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, ch => ch.charCodeAt(0))));
    return { to: cut(d.t, 28), msg: cut(d.m, 260), from: cut(d.f, 28), s: THEMES[d.s] ? d.s : 'classic' };
  } catch (e) {
    return { to: '', msg: '', from: '', s: 'classic' };
  }
}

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
  fontCache = [
    { name: 'Great Vibes', data: gv, weight: 400, style: 'normal' },
    { name: 'Outfit', data: o4, weight: 400, style: 'normal' },
    { name: 'Outfit', data: o6, weight: 600, style: 'normal' }
  ];
  if (dv) fontCache.push({ name: 'Noto Sans Devanagari', data: dv, weight: 400, style: 'normal' });
  return fontCache;
}

function berries(color) {
  return `<div style="display:flex;gap:6px"><div style="display:flex;width:22px;height:22px;border-radius:11px;background:#e3132a"></div><div style="display:flex;width:22px;height:22px;border-radius:11px;background:#e3132a"></div><div style="display:flex;width:22px;height:22px;border-radius:11px;background:${color}"></div></div>`;
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const d = readCard(url.searchParams.get('c') || '');
  const T = THEMES[d.s];
  const base = (env && env.FONT_BASE) || 'https://cdn.jsdelivr.net/npm/@fontsource';
  const to = d.to ? `Dear ${d.to},` : 'A Christmas card for you';
  const msg = d.msg ? cut(d.msg, 110) : '';
  const from = d.from ? `With love, ${d.from}` : '';

  const html = `
  <div style="width:1200px;height:630px;display:flex;background:${T.bg};padding:28px;font-family:Outfit">
    <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;border:4px solid ${T.line};border-radius:24px;padding:20px 60px">
      <div style="display:flex;width:100%;justify-content:space-between;margin-top:-6px">${berries('#1f7a3d')}${berries('#1f7a3d')}</div>
      <div style="display:flex;font-family:'Great Vibes';font-size:112px;color:${T.title};line-height:1;margin-top:-10px">Merry Christmas</div>
      <div style="display:flex;font-size:44px;font-weight:600;color:${T.sub};margin-top:14px">${to}</div>
      ${msg ? `<div style="display:flex;text-align:center;justify-content:center;font-size:30px;color:${T.ink};margin-top:12px;max-width:960px;line-height:1.3">${msg}</div>` : ''}
      ${from ? `<div style="display:flex;font-family:'Great Vibes';font-size:54px;color:${T.title};margin-top:12px">${from}</div>` : ''}
      <div style="display:flex;margin-top:16px;background:${T.pill};color:${T.pillInk};font-size:26px;font-weight:600;padding:10px 30px;border-radius:40px">Tap to open your card</div>
    </div>
  </div>`;

  try {
    const res = new ImageResponse(html.replace(/>\s+</g, '><').trim(), { width: 1200, height: 630, fonts: await loadFonts(base) });
    const out = new Response(res.body, res);
    out.headers.set('Cache-Control', 'public, max-age=86400, s-maxage=31536000');
    return out;
  } catch (e) {
    return new Response('Preview error: ' + e.message, { status: 500 });
  }
}
