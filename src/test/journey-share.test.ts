import { describe, expect, it } from 'vitest';
import { shareLink, shareMessage, waPhone, whatsappUrl } from '@/modules/jornada-misteriosa/share';

const ID = '3f2b1c7e-1111-4222-8333-444455556666';
describe('aviso pelo WhatsApp da Jornada Misteriosa', () => {
  it('a mensagem padrão leva o texto combinado e o link direto da caixa', () => {
    const m = shareMessage('step', ID);
    expect(m.startsWith('🎁 Uma nova missão misteriosa está esperando por você!')).toBe(true);
    expect(m).toContain('Seu amor preparou mais um desafio especial. Abra sua caixa e descubra o que está por vir. 🤫❤️');
    expect(m.endsWith(`/jornada-misteriosa?caixa=${ID}`)).toBe(true);
  });
  it('o link só carrega um identificador, nunca texto da missão', () => {
    expect(new URL(shareLink('step', ID)).search).toBe(`?caixa=${ID}`);
    expect(new URL(shareLink('reveal', ID)).search).toBe('?revelacao=1');
  });
  it('com número abre a conversa do parceiro; sem número deixa escolher o destinatário', () => {
    expect(whatsappUrl('(11) 91234-5678', 'oi')).toBe('https://wa.me/5511912345678?text=oi');
    expect(whatsappUrl('', 'oi')).toBe('https://wa.me/?text=oi');
    expect(whatsappUrl('123', 'oi')).toBe('https://wa.me/?text=oi');
    expect(waPhone('+55 11 91234-5678')).toBe('5511912345678');
  });
});
