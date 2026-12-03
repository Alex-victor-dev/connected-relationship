// Pure parsing for the old "Robôs da Surpresa" share pages (client-safe, testable).
export type LegacyGift = { slot: number; name: string; message: string; photoUrl: string | null };
export const LEGACY_HOST = 'robot-gift-reveal.lovable.app';

/** Accepts the share link (/s/<id>) or an edit link (/editar/<token>) of the old app. */
export function parseLegacyLink(input: string): string | null {
  let u: URL;
  try { u = new URL(input.trim()); } catch { return null; }
  if (u.protocol !== 'https:' || u.hostname !== LEGACY_HOST) return null;
  if (/^\/s\/[0-9a-f-]{36}\/?$/i.test(u.pathname) || /^\/editar\/[A-Za-z0-9]{20,100}\/?$/.test(u.pathname)) return `https://${LEGACY_HOST}${u.pathname.replace(/\/$/, '')}`;
  return null;
}

function unescapeJs(s: string) {
  return s.replace(/\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|.)/g, (_, e: string) => {
    if (e[0] === 'x' || (e[0] === 'u' && e.length === 5)) return String.fromCharCode(parseInt(e.slice(1), 16));
    return ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0' } as Record<string, string>)[e] ?? e;
  });
}

const STR = '"((?:[^"\\\\]|\\\\.)*)"';
const GIFT_RE = new RegExp(`slot:(\\d+),name:${STR},message:${STR},photoUrl:(?:${STR}|null)`, 'g');

/** Extracts gifts from the page's dehydrated data; keeps only filled slots 0-8. */
export function extractLegacyGifts(html: string): LegacyGift[] {
  const out = new Map<number, LegacyGift>();
  for (const m of html.matchAll(GIFT_RE)) {
    const slot = Number(m[1]);
    if (slot < 0 || slot > 8) continue;
    const g = { slot, name: unescapeJs(m[2] ?? "").trim().slice(0, 80), message: unescapeJs(m[3] ?? "").trim().slice(0, 600), photoUrl: m[4] ? unescapeJs(m[4]) : null };
    if (g.name || g.photoUrl) out.set(slot, g);
  }
  return [...out.values()];
}

export function isLegacyPhotoUrl(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && (u.hostname.endsWith('.lovable.cloud') || u.hostname.endsWith('.supabase.co')) && u.pathname.includes('/storage/v1/object/sign/gift-photos/');
  } catch { return false; }
}
