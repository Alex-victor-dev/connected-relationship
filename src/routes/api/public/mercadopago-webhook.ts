import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/public/mercadopago-webhook')({ server: { handlers: { POST: async ({ request }) => {
  const url = new URL(request.url);
  const type = url.searchParams.get('type') || url.searchParams.get('topic');
  const id = url.searchParams.get('data.id') || url.searchParams.get('id');
  if (type !== 'payment' || !id || !/^\d{1,30}$/.test(id)) return new Response('ok');
  try {
    // Unsigned notifications only trigger a trusted provider read; their body can never grant VIP.
    const { confirmMercadoPayment } = await import('@/lib/mercadopago.server');
    await confirmMercadoPayment(id);
    return new Response('ok');
  } catch { return new Response('Retry later', { status: 500 }); }
} } } });
