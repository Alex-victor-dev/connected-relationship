import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
export type Row<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export async function loadRelationship() {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error('Entre novamente para continuar.');
  const uid = userData.user.id;
  const profileResult = await supabase.from('profiles').select('*').eq('id', uid).single();
  if (profileResult.error) throw profileResult.error;
  const relResult = await supabase.rpc('current_relationship_id');
  if (relResult.error) throw relResult.error;
  const rid = relResult.data;
  if (!rid) return { user: userData.user, profile: profileResult.data, relationship: null, members: [], areas: [], evaluations: [], complaints: [], suggestions: [], actions: [], alerts: [], activity: [], approvals: [], actionMembers: [], notifications: await getNotifications() };
  const results = await Promise.all([
    supabase.from('relationships').select('*').eq('id', rid).single(),
    supabase.from('relationship_members').select('*, profiles(*)').eq('relationship_id', rid).eq('status','active'),
    supabase.from('relationship_areas').select('*').eq('relationship_id', rid).order('position'),
    supabase.from('evaluations').select('*').eq('relationship_id', rid).order('created_at', { ascending: false }),
    supabase.from('complaints').select('*').eq('relationship_id', rid).order('created_at', { ascending: false }),
    supabase.from('suggestions').select('*').eq('relationship_id', rid).order('created_at', { ascending: false }),
    supabase.from('improvement_actions').select('*').eq('relationship_id', rid).order('created_at', { ascending: false }),
    supabase.from('regression_alerts').select('*').eq('relationship_id', rid).order('created_at', { ascending: false }),
    supabase.from('activity_log').select('*').eq('relationship_id', rid).order('created_at', { ascending: false }),
    supabase.from('suggestion_approvals').select('*'),
    supabase.from('improvement_action_members').select('*'),
  ]);
  for (const result of results) if (result.error) throw result.error;
  return { user: userData.user, profile: profileResult.data, relationship: results[0].data,
    members: results[1].data ?? [], areas: results[2].data ?? [], evaluations: results[3].data ?? [],
    complaints: results[4].data ?? [], suggestions: results[5].data ?? [], actions: results[6].data ?? [],
    alerts: results[7].data ?? [], activity: results[8].data ?? [], approvals: results[9].data ?? [],
    actionMembers: results[10].data ?? [], notifications: await getNotifications() };
}
async function getNotifications() {
  const result = await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50);
  if (result.error) throw result.error;
  return result.data;
}
export const relationshipQuery = { queryKey: ['relationship'], queryFn: loadRelationship, staleTime: 15_000, refetchInterval: 30_000 };
export type RelationshipData = Awaited<ReturnType<typeof loadRelationship>>;