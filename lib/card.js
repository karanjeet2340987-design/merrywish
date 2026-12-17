// Shared helpers: read a card from its link code, and the colours of each card theme.

export const THEMES = {
  classic: { bg: '#a3121f', title: '#f8d77a', ink: '#fff6e8', sub: '#ffe3a8', line: '#e8c063', pill: '#f2c94c', pillInk: '#2a1a00' },
  night:   { bg: '#12305a', title: '#f8d77a', ink: '#ffffff', sub: '#cfe1ff', line: '#5f86bf', pill: '#f2c94c', pillInk: '#2a1a00' },
  green:   { bg: '#0f5131', title: '#f8d77a', ink: '#fff6e8', sub: '#ffe3a8', line: '#c9a440', pill: '#f2c94c', pillInk: '#2a1a00' },
  candy:   { bg: '#fffaf2', title: '#c8182a', ink: '#1f3a2a', sub: '#2b6b43', line: '#d4202f', pill: '#c8182a', pillInk: '#ffffff' }
};

// No emoji font in the picture, so emoji are dropped.
export const clean = s => String(s || '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();

export const cut = (s, n) => {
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
