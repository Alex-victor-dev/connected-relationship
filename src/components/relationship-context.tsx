import { createContext, useContext } from 'react';
import type { RelationshipData } from '@/services/relationship';
export const RelationshipContext = createContext<RelationshipData | null>(null);
export function useRelationship() {
  const value = useContext(RelationshipContext);
  if (!value) throw new Error('Contexto do relacionamento indisponível.');
  return value;
}