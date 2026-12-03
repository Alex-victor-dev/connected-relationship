import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { extractLegacyGifts, isLegacyPhotoUrl, parseLegacyLink } from './legacy-import';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export const importLegacyGifts = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ link: z.string().min(10).max(300), overwrite: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const url = parseLegacyLink(data.link);
    if (!url) return { ok: false as const, error: 'Cole o link do app antigo (robot-gift-reveal.lovable.app/s/... ou /editar/...).' };
    const db = context.supabase; const uid = context.userId;
    const { data: member } = await db.from('relationship_members').select('relationship_id').eq('user_id', uid).maybeSingle();
    if (!member) return { ok: false as const, error: 'Conecte-se ao seu par antes de importar.' };
    const rel = member.relationship_id;
    const { data: active } = await db.from('surprise_exchanges').select('id').eq('relationship_id', rel).not('phase', 'in', '(complete,cancelled)').limit(1);
    if (active?.length) return { ok: false as const, error: 'Encerre a troca em andamento antes de importar.' };

    let html = '';
    try {
      const res = await fetch(url, { headers: { accept: 'text/html' } });
      if (!res.ok) return { ok: false as const, error: 'Não encontramos essa surpresa. Confira se o link está completo.' };
      html = await res.text();
    } catch (e) { console.error('legacy fetch', e); return { ok: false as const, error: 'O app antigo não respondeu. Tente de novo em instantes.' }; }
    const gifts = extractLegacyGifts(html);
    if (!gifts.length) {
      const hint = /exchangeOnly:!0|accountOwned:!0/.test(html)
        ? (html.includes('accountOwned:!0') ? 'Esse link de edição está ligado a uma conta. Use o link de compartilhar (/s/...).' : 'Essa surpresa está numa troca em andamento no app antigo. Encerre a troca lá e tente de novo.')
        : 'Não encontramos presentes nesse link.';
      return { ok: false as const, error: hint };
    }
    const { data: mine } = await db.from('surprise_gifts').select('slot,photo_path').eq('relationship_id', rel).eq('owner_id', uid);
    const existing = new Map((mine ?? []).map(g => [g.slot, g.photo_path]));

    let imported = 0, skipped = 0, photoFailed = 0;
    for (const g of gifts) {
      if (existing.has(g.slot) && !data.overwrite) { skipped++; continue; }
      let photo_path: string | null = null;
      if (g.photoUrl && isLegacyPhotoUrl(g.photoUrl)) {
        try {
          const r = await fetch(g.photoUrl);
          const type = (r.headers.get('content-type') ?? '').split(';')[0] ?? '';
          const buf = r.ok ? await r.arrayBuffer() : null;
          if (buf && TYPES[type] && buf.byteLength <= 10 * 1024 * 1024) {
            const path = `${rel}/${uid}/${g.slot}-${crypto.randomUUID()}.${TYPES[type]}`;
            const { error } = await db.storage.from('surprise-photos').upload(path, buf, { contentType: type });
            if (!error) photo_path = path; else console.error('upload', error.message);
          }
        } catch (e) { console.error('photo', e); }
        if (!photo_path) photoFailed++;
      }
      const { error } = await db.from('surprise_gifts').upsert({ relationship_id: rel, owner_id: uid, slot: g.slot, name: g.name || 'Presente', message: g.message, photo_path });
      if (error) { console.error('gift', error.message); if (photo_path) await db.storage.from('surprise-photos').remove([photo_path]); continue; }
      const old = existing.get(g.slot);
      if (old) await db.storage.from('surprise-photos').remove([old]);
      imported++;
    }
    return { ok: true as const, imported, skipped, photoFailed };
  });
