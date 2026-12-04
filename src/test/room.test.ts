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

import { latestBubble, pendingInvite, type RoomEvent } from '@/lib/room';
describe('room interactions', () => {
  const now = Date.parse('2026-12-04T03:00:00.000Z');
  const ev = (p: Partial<RoomEvent>): RoomEvent => ({ id: 'x', sender_id: 'a', kind: 'invite', spot: 'bed', body: '', response: null, created_at: '2026-12-04T02:50:00.000Z', ...p });
  it('shows only invites from the partner that are unanswered and not expired', () => {
    expect(pendingInvite([ev({})], 'b', now)?.id).toBe('x');
    expect(pendingInvite([ev({})], 'a', now)).toBeUndefined();
    expect(pendingInvite([ev({ response: 'accepted' })], 'b', now)).toBeUndefined();
    expect(pendingInvite([ev({ created_at: '2026-12-04T00:30:00.000Z' })], 'b', now)).toBeUndefined();
  });
  it('hides speech bubbles older than 30 minutes', () => {
    expect(latestBubble([ev({ kind: 'say', body: 'oi' })], 'a', now)?.body).toBe('oi');
    expect(latestBubble([ev({ kind: 'say', body: 'oi', created_at: '2026-12-04T02:00:00.000Z' })], 'a', now)).toBeUndefined();
  });
});
