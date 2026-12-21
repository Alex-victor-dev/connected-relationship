import { describe, expect, it } from 'vitest';
import { countdown, journeyAccess, delayToIso, nextStage, organizerOps, participantSees, reopenTarget, SECRET } from '@/modules/jornada-misteriosa/rules';

describe('Jornada Misteriosa rules', () => {
  it('never shows the participant a mission that was not released', () => {
    for (const s of ['DRAFT', 'HIDDEN', 'DEFERRED', 'CANCELLED'] as const) expect(participantSees(s, true, 'active')).toBe('nothing');
  });
  it('hides a scheduled mission unless the organizer chose to show the countdown', () => {
    expect(participantSees('SCHEDULED', false, 'active')).toBe('nothing');
    expect(participantSees('SCHEDULED', true, 'active')).toBe('countdown');
    expect(participantSees('SCHEDULED', true, 'paused')).toBe('nothing');
  });
  it('sends a closed box first and the content only after it is opened', () => {
    expect(participantSees('AVAILABLE', false, 'active')).toBe('box');
    expect(participantSees('REVEALED', false, 'active')).toBe('content');
  });
  it('keeps a mission waiting for approval visible to the participant', () => {
    expect(participantSees('PENDING_APPROVAL', false, 'active')).toBe('content');
  });
  it('lets the organizer release, reschedule, postpone and cancel only missions that are still secret', () => {
    expect(organizerOps('SCHEDULED', 'active')).toEqual(expect.arrayContaining(['release', 'schedule', 'defer', 'cancel']));
    for (const op of ['release', 'schedule', 'defer', 'edit'] as const) expect(organizerOps('REVEALED', 'active')).not.toContain(op);
    expect(organizerOps('COMPLETED', 'active')).toEqual([]);
  });
  it('does not release missions while the experience is paused', () => {
    for (const s of SECRET) expect(organizerOps(s, 'paused')).not.toContain('release');
  });
  it('never sends an opened mission back to a secret state', () => {
    expect(reopenTarget(true)).toBe('REVEALED');
    expect(SECRET).not.toContain(reopenTarget(false));
  });
  it('counts down to the scheduled moment', () => {
    const now = Date.UTC(2026, 11, 21, 12, 0, 0);
    expect(countdown(new Date(now + 90_061_000).toISOString(), now)).toEqual({ done: false, text: '1d 01:01:01' });
    expect(countdown(new Date(now - 1000).toISOString(), now).done).toBe(true);
    expect(delayToIso(2, 'h', now)).toBe(new Date(now + 7_200_000).toISOString());
    expect(delayToIso(0, 'min', now)).toBeNull();
  });
  it('ends the relationship stages at married, with no required family stage', () => {
    expect(nextStage('namorados')).toBe('noivos');
    expect(nextStage('noivos')).toBe('casados');
    expect(nextStage('casados')).toBeNull();
  });
  it('opens the full Jornada only for an active Casal VIP, and keeps what was already started after it ends', () => {
    expect(journeyAccess(false, false, false)).toBe('showcase');
    expect(journeyAccess(true, false, false)).toBe('full');
    expect(journeyAccess(false, true, true)).toBe('continue');
    expect(journeyAccess(false, false, true)).toBe('history');
  });
});
