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
  it('hides speech bubbles older than 1 minute', () => {
    expect(latestBubble([ev({ kind: 'say', body: 'oi', created_at: new Date(now - 30_000).toISOString() })], 'a', now)?.body).toBe('oi');
    expect(latestBubble([ev({ kind: 'say', body: 'oi', created_at: new Date(now - 61_000).toISOString() })], 'a', now)).toBeUndefined();
    expect(latestBubble([ev({ kind: 'say', body: 'oi', created_at: '2026-12-04T02:00:00.000Z' })], 'a', now)).toBeUndefined();
  });
});

import { isSpooning as spoonCheck } from '@/lib/room';
describe('isSpooning', () => {
  const ev = (created_at: string) => ({ id: '1', sender_id: 'a', kind: 'touch', spot: null, body: 'spoon', response: null, created_at });
  const bed = (updated_at: string) => ({ spot: 'bed', updated_at });
  it('holds when both are on the bed and nobody moved since', () => {
    expect(spoonCheck([ev('2026-01-01T10:00:00Z')], [bed('2026-01-01T09:00:00Z'), bed('2026-01-01T09:30:00Z')])).toBe(true);
  });
  it('ends when someone moves after the spoon', () => {
    expect(spoonCheck([ev('2026-01-01T10:00:00Z')], [bed('2026-01-01T09:00:00Z'), bed('2026-01-01T11:00:00Z')])).toBe(false);
  });
  it('needs both on the bed', () => {
    expect(spoonCheck([ev('2026-01-01T10:00:00Z')], [bed('2026-01-01T09:00:00Z'), { spot: 'sofa', updated_at: '2026-01-01T09:00:00Z' }])).toBe(false);
  });
});

import { ownedPet, owns, weekStart } from '@/lib/economy';
describe('couple economy', () => {
  it('weeks start on Monday', () => {
    expect(weekStart(new Date('2026-12-04T12:00:00Z'))).toBe('2026-11-30');
    expect(weekStart(new Date('2026-11-30T01:00:00Z'))).toBe('2026-11-30');
  });
  it('only confirmed purchases count as owned', () => {
    const list = [{ id: '1', item_key: 'pet_cat', cost: 120, status: 'proposed', proposed_by: 'a' }];
    expect(ownedPet(list)).toBeUndefined();
    expect(owns(list, 'pet_cat')).toBe(false);
    expect(ownedPet([{ ...list[0]!, status: 'owned' }])?.emoji).toBe('🐱');
  });
});

import { movieBody, movieSession, MOVIE_COUNTDOWN_MS } from '@/lib/room';
describe('movieSession', () => {
  const at = (s: string) => ({ spot: 'sofa', updated_at: s });
  const ev = { id: 'm', sender_id: 'a', kind: 'touch', spot: null, body: movieBody('Titanic'), response: null, created_at: '2026-01-01T10:00:00Z' };
  it('holds while both sit on the sofa after the movie touch', () => {
    const s = movieSession([ev], [at('2026-01-01T09:00:00Z'), at('2026-01-01T09:30:00Z')]);
    expect(s?.title).toBe('Titanic');
    expect(s?.playAt).toBe(Date.parse(ev.created_at) + MOVIE_COUNTDOWN_MS);
  });
  it('ends when someone moves or leaves the sofa', () => {
    expect(movieSession([ev], [at('2026-01-01T09:00:00Z'), at('2026-01-01T11:00:00Z')])).toBeUndefined();
    expect(movieSession([ev], [at('2026-01-01T09:00:00Z'), { spot: 'bed', updated_at: '2026-01-01T09:00:00Z' }])).toBeUndefined();
  });
});
