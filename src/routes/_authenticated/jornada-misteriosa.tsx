import { createFileRoute } from '@tanstack/react-router';
import { JourneyPage } from '@/modules/jornada-misteriosa/journey-page';
import { pageHead } from '@/lib/meta';
// The link sent by WhatsApp carries only an opaque id; the head text stays generic so its preview reveals nothing.
const UUID = /^[0-9a-f-]{36}$/i;
export const Route = createFileRoute('/_authenticated/jornada-misteriosa')({
  validateSearch: (search: Record<string, unknown>): { caixa?: string; revelacao?: string } => ({
    ...(typeof search['caixa'] === 'string' && UUID.test(search['caixa']) ? { caixa: search['caixa'] } : {}),
    ...(search['revelacao'] !== undefined ? { revelacao: '1' } : {}),
  }),
  head: () => pageHead('Jornada Misteriosa', 'Uma surpresa preparada com carinho.'), component: Page });
function Page() { const s = Route.useSearch(); return <JourneyPage focus={s.caixa ?? null} reveal={!!s.revelacao} />; }
