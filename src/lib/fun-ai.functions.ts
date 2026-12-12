import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

// VIP-only: the AI bills the workspace, and the couple's VIP status is re-checked on the server.
export const aiChallenge = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ relationshipId: z.string().uuid(), area: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const member = await context.supabase.rpc('is_member', { _rel: data.relationshipId, _uid: context.userId });
    const vip = await context.supabase.rpc('is_couple_vip', { _rel: data.relationshipId });
    if (!member.data) throw new Error('Relacionamento indisponível.');
    if (!vip.data) return { error: 'vip' as const, text: '' };
    const { streamResponse, GatewayError } = await import('@lovable.dev/ai-gateway');
    let text = '';
    try {
      const stream = await streamResponse({ model: 'openai/gpt-6-astra',
        instructions: 'Você cria desafios curtos, leves e carinhosos para casais, em português do Brasil. Responda só com o desafio, em uma frase de até 25 palavras, terminando com um emoji. Nunca soe como cobrança ou terapia; nada explícito.',
        input: `Crie um desafio inédito para hoje que ajude o casal a nutrir a área "${data.area}".` });
      for await (const ev of stream) if (ev.type === 'response.output_text.delta') text += ev.delta;
    } catch (e) {
      if (e instanceof GatewayError) { console.error('ai challenge', e.code, e.ids); return { error: 'ai' as const, text: '' }; }
      throw e;
    }
    return { error: null, text: text.trim() };
  });
