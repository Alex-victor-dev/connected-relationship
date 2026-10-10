import { createFileRoute, redirect } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { AppShell } from '@/components/app-shell';
import { Loading } from '@/components/common';
import { relationshipQuery } from '@/services/relationship';
export const Route = createFileRoute('/_authenticated')({ ssr:false, beforeLoad:async({location})=>{const {data,error}=await supabase.auth.getUser();if(error||!data.user)throw redirect({to:'/auth',search:{next:location.href}});}, loader:({context})=>context.queryClient.ensureQueryData(relationshipQuery), component:AppShell,pendingComponent:Loading });