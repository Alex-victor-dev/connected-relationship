import { describe, expect, it } from 'vitest';
import { extractLegacyGifts, isLegacyPhotoUrl, parseLegacyLink } from '@/lib/legacy-import';

describe('legacy import', () => {
  it('accepts only links from the old app', () => {
    expect(parseLegacyLink('https://robot-gift-reveal.lovable.app/s/0b1c2d3e-0000-4000-8000-000000000000')).toContain('/s/');
    expect(parseLegacyLink('https://evil.example/s/0b1c2d3e-0000-4000-8000-000000000000')).toBeNull();
  });
  it('reads gifts from the dehydrated page data', () => {
    const html = 'gifts:$R[9]=[{slot:0,name:"Camisola rubi",message:"Para voc\\xEA \\"amor\\"",photoUrl:"https://c--x.lovable.cloud/storage/v1/object/sign/gift-photos/a.jpg?token=1"},{slot:1,name:"",message:"",photoUrl:null},{slot:5,name:"Chocolate",message:"",photoUrl:null}]';
    const g = extractLegacyGifts(html);
    expect(g.map(x => x.slot)).toEqual([0, 5]);
    expect(g[0]?.message).toBe('Para você "amor"');
    expect(isLegacyPhotoUrl(g[0]?.photoUrl ?? '')).toBe(true);
    expect(isLegacyPhotoUrl('https://evil.example/storage/v1/object/sign/gift-photos/a.jpg')).toBe(false);
  });
});
