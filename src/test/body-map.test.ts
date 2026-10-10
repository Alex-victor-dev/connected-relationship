import { describe, it, expect } from 'vitest';
import { areaInsight, bodyRegions, mapValue, regionAreas, regionInsight, satisfactionClass } from '@/lib/body-map';
import type { RelationshipData, Row } from '@/services/relationship';

function fixture(sharing = true) {
  return { user:{id:'me'}, relationship:{id:'rel',share_individual_scores:sharing}, members:[{user_id:'me'},{user_id:'partner'}], areas:[{id:'chest',relationship_id:'rel',name:'Carinho e afeto'}], evaluations:[
    {id:'a',relationship_id:'rel',area_id:'chest',evaluator_id:'me',score:2,created_at:'2026-10-10'},
    {id:'b',relationship_id:'rel',area_id:'chest',evaluator_id:'me',score:5,created_at:'2026-10-09'},
    {id:'c',relationship_id:'rel',area_id:'chest',evaluator_id:'partner',score:4,created_at:'2026-10-10'},
    {id:'d',relationship_id:'rel',area_id:'chest',evaluator_id:'partner',score:4,created_at:'2026-10-09'},
    {id:'e',relationship_id:'unrelated',area_id:'chest',evaluator_id:'me',score:5,created_at:'2026-10-11'},
    {id:'f',relationship_id:'rel',area_id:'chest',evaluator_id:'outsider',score:1,created_at:'2026-10-12'},
  ] } as unknown as RelationshipData;
}
describe('Privacy-aware body map', () => {
  it('calculates real means, previous scores, perception difference and individual regression', () => {
    const result=areaInsight(fixture(),'chest');
    expect(result).toMatchObject({mine:2,other:4,average:3,previous:4.5,difference:2,mineChange:-3,otherChange:0,regressed:true});
    expect(mapValue(result,'mine').score).toBe(2);
    expect(mapValue(result,'partner').score).toBe(4);
  });
  it('never exposes hidden partner scores even if accidentally supplied to the presentation layer', () => {
    const result=areaInsight(fixture(false),'chest');
    expect(result.other).toBeNull();expect(result.average).toBeNull();
    expect(mapValue(result,'partner').score).toBeNull();
    expect(mapValue(result,'couple')).toMatchObject({score:2,incomplete:true});
  });
  it('requires the current user to answer before partner scores can appear', () => {
    const data=fixture();data.evaluations=data.evaluations.filter(row=>row.evaluator_id!=='me');
    expect(areaInsight(data,'chest').other).toBeNull();
  });
  it('does not turn missing evaluations into zero or a rating', () => {
    const data=fixture();data.evaluations=[];
    expect(mapValue(areaInsight(data,'chest'),'couple').score).toBeNull();
    expect(satisfactionClass(null)).toBe('heat-unrated');
  });
  it('groups overlapping conceptual areas and marks partial region data', () => {
    const data=fixture();data.areas.push({id:'emotional',relationship_id:'rel',name:'Conexão emocional'} as Row<'relationship_areas'>);
    const region=bodyRegions.find(row=>row.id==='chest');if(!region)throw new Error('Missing region');
    expect(regionAreas(data.areas,region)).toHaveLength(2);
    expect(regionInsight(data,region,'couple')).toMatchObject({score:3,incomplete:true,rated:1});
  });
  it('covers all twenty areas and the five color levels', () => {
    expect(new Set(bodyRegions.flatMap(row=>row.positions)).size).toBe(20);
    for(let score=1;score<=5;score++)expect(satisfactionClass(score)).toBe(`heat-${score}`);
  });
});