import { HAIR_COLORS, OUTFIT_COLORS, SKIN_TONES, type AvatarLook } from '@/lib/avatars';
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16); const c = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}
/** Chibi-style couple avatar drawn from a look; purely decorative pieces swap by key. */
export function MiniAvatar({ look, className, title, mood = 'default' }: { look: AvatarLook; className?: string; title?: string; mood?: 'default' | 'sleep' | 'kiss' }) {
  const skin = SKIN_TONES[look.skin]; const hair = HAIR_COLORS[look.hair_color]; const cloth = OUTFIT_COLORS[look.outfit_color];
  const clothDark = shade(cloth, .72); const hairDark = shade(hair, .75);
  const back = { long: <path d="M28 52 Q26 100 34 112 L86 112 Q94 100 92 52 Z" fill={hair} />, wavy: <path d="M30 52 Q24 80 32 92 Q28 98 36 100 L84 100 Q92 98 88 92 Q96 80 90 52 Z" fill={hair} />,
    curly: <g fill={hair}>{[[32,50],[88,50],[28,66],[92,66],[34,80],[86,80]].map(([x,y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="11" />)}</g>,
    bun: <circle cx="60" cy="16" r="13" fill={hair} />, short: null, buzz: null }[look.hair];
  const front = {
    short: <path d="M31 50 Q30 22 60 20 Q90 22 89 50 Q80 34 62 36 Q48 32 31 50 Z" fill={hair} />,
    buzz: <path d="M33 46 Q34 24 60 23 Q86 24 87 46 Q74 34 60 34 Q46 34 33 46 Z" fill={hairDark} opacity=".85" />,
    long: <path d="M30 56 Q28 20 60 20 Q92 20 90 56 Q84 36 70 34 Q56 40 40 38 Q32 44 30 56 Z" fill={hair} />,
    wavy: <path d="M30 54 Q28 20 60 20 Q92 20 90 54 Q86 40 76 40 Q70 32 60 38 Q50 32 44 40 Q34 40 30 54 Z" fill={hair} />,
    curly: <g fill={hair}>{[[40,30],[52,24],[66,24],[80,30],[34,42],[86,42]].map(([x,y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="11" />)}</g>,
    bun: <path d="M31 52 Q30 24 60 24 Q90 24 89 52 Q80 36 60 36 Q40 36 31 52 Z" fill={hair} />,
  }[look.hair];
  const top = { casual: <><path d="M36 112 Q36 100 60 100 Q84 100 84 112 L88 150 L32 150 Z" fill={cloth} /><path d="M52 100 Q60 110 68 100" fill="none" stroke={clothDark} strokeWidth="2" /></>,
    hoodie: <><path d="M34 114 Q34 98 60 98 Q86 98 86 114 L90 152 L30 152 Z" fill={cloth} /><path d="M46 100 Q60 116 74 100" fill={clothDark} /><rect x="48" y="128" width="24" height="12" rx="4" fill={clothDark} /></>,
    pajama: <><path d="M36 112 Q36 100 60 100 Q84 100 84 112 L88 150 L32 150 Z" fill={cloth} />{[[46,118],[66,126],[50,138],[72,142],[58,112]].map(([x,y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.4" fill="#fff" opacity=".7" />)}</>,
    work: <><path d="M36 112 Q36 100 60 100 Q84 100 84 112 L88 150 L32 150 Z" fill={cloth} /><path d="M54 100 L60 132 L66 100 Z" fill="#f8fafc" /><path d="M58 104 L60 126 L62 104 Z" fill={clothDark} /></> }[look.outfit];
  const legs = look.outfit === 'pajama' ? cloth : look.outfit === 'work' ? '#1e293b' : '#3b4a6b';
  return <svg viewBox="0 0 120 200" className={className} role="img" aria-label={title ?? 'Mini-avatar'}>
    <ellipse cx="60" cy="192" rx="30" ry="5" fill="#000" opacity=".25" />
    {back}
    <rect x="42" y="148" width="15" height="38" rx="6" fill={legs} /><rect x="63" y="148" width="15" height="38" rx="6" fill={legs} />
    <ellipse cx="49" cy="188" rx="10" ry="5" fill="#0f172a" /><ellipse cx="71" cy="188" rx="10" ry="5" fill="#0f172a" />
    <rect x="24" y="106" width="13" height="36" rx="6" fill={cloth} transform="rotate(10 30 108)" /><rect x="83" y="106" width="13" height="36" rx="6" fill={cloth} transform="rotate(-10 90 108)" />
    <circle cx="26" cy="142" r="6" fill={skin} /><circle cx="94" cy="142" r="6" fill={skin} />
    {top}
    <rect x="54" y="88" width="12" height="14" fill={shade(skin, .9)} />
    <circle cx="60" cy="56" r="30" fill={skin} />
    <ellipse cx="30" cy="60" rx="4" ry="6" fill={skin} /><ellipse cx="90" cy="60" rx="4" ry="6" fill={skin} />
    {look.accessory === 'beard' && <path d="M36 62 Q40 92 60 92 Q80 92 84 62 Q78 78 60 78 Q42 78 36 62 Z" fill={hairDark} />}
    {mood === 'default'
      ? <><ellipse cx="49" cy="60" rx="3.6" ry="4.4" fill="#1e1b2e" /><ellipse cx="71" cy="60" rx="3.6" ry="4.4" fill="#1e1b2e" />
        <circle cx="50.2" cy="58.4" r="1.2" fill="#fff" /><circle cx="72.2" cy="58.4" r="1.2" fill="#fff" /></>
      : <path d="M44 60 Q49 64 54 60 M66 60 Q71 64 76 60" fill="none" stroke="#1e1b2e" strokeWidth="2.2" strokeLinecap="round" />}
    <ellipse cx="42" cy="70" rx="5" ry="3" fill="#f472b6" opacity=".35" /><ellipse cx="78" cy="70" rx="5" ry="3" fill="#f472b6" opacity=".35" />
    {mood === 'kiss' ? <ellipse cx="60" cy="74" rx="3.4" ry="3" fill="#be3455" />
      : mood === 'sleep' ? <path d="M56 74 Q60 76 64 74" fill="none" stroke="#7c2d3a" strokeWidth="2" strokeLinecap="round" />
      : <path d="M53 72 Q60 78 67 72" fill="none" stroke="#7c2d3a" strokeWidth="2.2" strokeLinecap="round" />}
    {front}
    {look.accessory === 'glasses' && <g fill="none" stroke="#e2e8f0" strokeWidth="2"><circle cx="49" cy="60" r="8" /><circle cx="71" cy="60" r="8" /><path d="M57 60 H63" /></g>}
    {look.accessory === 'headphones' && <g><path d="M28 58 Q28 18 60 18 Q92 18 92 58" fill="none" stroke="#0f172a" strokeWidth="5" /><rect x="22" y="50" width="11" height="18" rx="5" fill={clothDark} /><rect x="87" y="50" width="11" height="18" rx="5" fill={clothDark} /></g>}
    {look.accessory === 'tiara' && <path d="M42 30 L48 20 L54 28 L60 16 L66 28 L72 20 L78 30 Z" fill="#facc15" stroke="#fde68a" strokeWidth="1" />}
    {look.accessory === 'cap' && <g><path d="M30 42 Q30 18 60 18 Q90 18 90 42 Z" fill={clothDark} /><path d="M60 40 Q90 38 104 44 Q90 48 60 44 Z" fill={clothDark} /></g>}
  </svg>;
}
