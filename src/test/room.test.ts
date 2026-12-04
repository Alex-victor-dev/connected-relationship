import { describe, expect, it } from 'vitest';
import { formatRoomActivity, getRoomSpot, resolveRoomSpot } from '@/lib/room';

describe('couple room positions', () => {
  it('uses the sofa only as the initial visual position when nothing is saved', () => {
    expect(resolveRoomSpot(null)).toBe('sofa');
    expect(resolveRoomSpot('unknown')).toBe('sofa');
  });

  it('shows the working status only for the desk', () => {
    expect(getRoomSpot('desk').status).toBe('Trabalhando');
    expect(getRoomSpot('bed').status).toBe('Descansando');
  });

  it('describes elapsed time without claiming anyone is online', () => {
    const now = Date.parse('2026-12-04T00:15:00.000Z');
    expect(formatRoomActivity('2026-12-04T00:00:00.000Z', now)).toBe('há 15 min');
    expect(formatRoomActivity(null, now)).toBe('Sem posição salva');
  });
});
