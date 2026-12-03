import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
/** Listens to the private per-exchange doorbell and refetches the room state. */
export function useSurpriseLive(id: string) {
  const qc = useQueryClient();
  const [live, setLive] = useState(false);
  useEffect(() => {
    let seen = false;
    const channel = supabase.channel(`surprise:${id}`, { config: { private: true } })
      .on('broadcast', { event: 'changed' }, () => { void qc.invalidateQueries({ queryKey: ['surprise-exchange', id] }); })
      .subscribe(status => {
        if (status === 'SUBSCRIBED') { setLive(true); if (seen) void qc.invalidateQueries({ queryKey: ['surprise-exchange', id] }); seen = true; }
        else setLive(false);
      });
    void supabase.realtime.setAuth();
    return () => { void supabase.removeChannel(channel); };
  }, [id, qc]);
  return live;
}
