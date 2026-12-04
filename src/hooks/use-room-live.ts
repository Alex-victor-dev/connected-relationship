import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Refetches room positions and interactions when either partner acts; RLS limits rows to the couple. */
export function useRoomLive(rel: string | undefined, onEvent?: (row: { sender_id: string; kind: string; body: string }) => void) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!rel) return;
    const channel = supabase.channel(`room-${rel}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'couple_room_state', filter: `relationship_id=eq.${rel}` },
        () => { void qc.invalidateQueries({ queryKey: ['couple-room', rel] }); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'couple_room_events', filter: `relationship_id=eq.${rel}` },
        payload => {
          void qc.invalidateQueries({ queryKey: ['couple-room-events', rel] });
          if (payload.eventType === 'INSERT') onEvent?.(payload.new as { sender_id: string; kind: string; body: string });
        })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'couple_fridge_notes', filter: `relationship_id=eq.${rel}` },
        payload => {
          void qc.invalidateQueries({ queryKey: ['couple-fridge', rel] });
          if (payload.eventType === 'INSERT') onEvent?.({ ...(payload.new as { author_id: string }), sender_id: (payload.new as { author_id: string }).author_id, kind: 'fridge', body: '' });
        })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'couple_purchases', filter: `relationship_id=eq.${rel}` },
        payload => {
          void qc.invalidateQueries({ queryKey: ['couple-economy', rel] });
          const row = payload.new as { proposed_by?: string; status?: string };
          if (payload.eventType === 'INSERT' && row.proposed_by) onEvent?.({ sender_id: row.proposed_by, kind: 'purchase', body: '' });
        })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'couple_mission_claims', filter: `relationship_id=eq.${rel}` },
        () => { void qc.invalidateQueries({ queryKey: ['couple-economy', rel] }); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rel, qc]);
}
