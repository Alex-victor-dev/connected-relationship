import type { GiftReaction, RobotAccessory, RobotSkin } from '@/lib/robots';
type Props = { slot: number; className?: string; happy?: boolean; skin?: RobotSkin; accessory?: RobotAccessory; reaction?: GiftReaction | undefined };
const HEAD_RX: Record<RobotSkin, number> = { classic: 8, feminine: 14, masculine: 3, cute: 20, gamer: 8 };

// Original block-toy robots drawn as SVG; colours come from the .robot-<key> token classes.
export function Robot({ slot, className, happy, skin = 'classic', accessory = 'none', reaction }: Props) {
  const hideTop = accessory === 'cap' || accessory === 'crown' || accessory === 'headphones';
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden="true">
      {/* antenna / top detail */}
      {!hideTop && <Top slot={slot} />}
      {/* head */}
      <rect x="28" y="30" width="64" height="44" rx={HEAD_RX[skin]} fill="var(--rb)" />
      <rect x="28" y="30" width="64" height="10" rx="5" fill="var(--rb-light)" opacity="0.55" />
      <rect x="20" y="44" width="8" height="16" rx="3" fill="var(--rb-dark)" />
      <rect x="92" y="44" width="8" height="16" rx="3" fill="var(--rb-dark)" />
      {/* face screen */}
      <rect x="36" y="42" width="48" height="24" rx="6" fill="var(--rb-face)" />
      {reaction && reaction !== 'celebrate' ? <ReactionFace reaction={reaction} /> : skin === 'classic' ? <Eyes slot={slot} happy={happy} /> : <SkinFace skin={skin} happy={happy} />}
      {/* neck */}
      <rect x="52" y="74" width="16" height="6" fill="var(--rb-dark)" />
      {/* body */}
      <rect x="30" y="80" width="60" height="44" rx="7" fill="var(--rb)" />
      <rect x="30" y="80" width="60" height="8" rx="4" fill="var(--rb-light)" opacity="0.45" />
      <rect x="44" y="92" width="32" height="22" rx="5" fill="var(--rb-dark)" />
      <Emblem slot={slot} />
      {/* arms */}
      <rect x="16" y="84" width="12" height="30" rx="5" fill="var(--rb-dark)" />
      <rect x="92" y="84" width="12" height="30" rx="5" fill="var(--rb-dark)" />
      <circle cx="22" cy="117" r="6" fill="var(--rb-light)" />
      <circle cx="98" cy="117" r="6" fill="var(--rb-light)" />
      {/* legs */}
      <rect x="38" y="124" width="16" height="16" rx="3" fill="var(--rb-dark)" />
      <rect x="66" y="124" width="16" height="16" rx="3" fill="var(--rb-dark)" />
      <rect x="34" y="138" width="24" height="8" rx="3" fill="var(--rb)" />
      <rect x="62" y="138" width="24" height="8" rx="3" fill="var(--rb)" />
      {skin === 'feminine' && <path d="M30 118 L90 118 L96 126 L24 126 Z" fill="var(--rb-light)" opacity="0.8" />}
      {skin === 'masculine' && <rect x="26" y="78" width="68" height="8" rx="3" fill="var(--rb-dark)" />}
      <Accessory kind={accessory} />
    </svg>
  );
}

function Studs() {
  return (
    <>
      <rect x="38" y="24" width="14" height="7" rx="2" fill="var(--rb-dark)" />
      <rect x="68" y="24" width="14" height="7" rx="2" fill="var(--rb-dark)" />
    </>
  );
}

function Top({ slot }: { slot: number }) {
  switch (slot) {
    case 0:
      return (
        <>
          <rect x="58" y="10" width="4" height="20" fill="var(--rb-dark)" />
          <circle cx="60" cy="9" r="7" fill="var(--rb-light)" />
          <circle cx="60" cy="9" r="3" fill="var(--rb)" />
        </>
      );
    case 1:
      return (
        <>
          <Studs />
          <path d="M64 2 L52 18 H60 L56 30 L70 13 H62 Z" fill="var(--rb-light)" />
        </>
      );
    case 2:
      return (
        <>
          <rect x="40" y="14" width="4" height="16" fill="var(--rb-dark)" transform="rotate(-15 42 30)" />
          <rect x="76" y="14" width="4" height="16" fill="var(--rb-dark)" transform="rotate(15 78 30)" />
          <circle cx="38" cy="13" r="5" fill="var(--rb-light)" />
          <circle cx="82" cy="13" r="5" fill="var(--rb-light)" />
        </>
      );
    case 3:
      return (
        <>
          <rect x="58" y="14" width="4" height="16" fill="var(--rb-dark)" />
          <path d="M60 16 C 46 14 44 2 50 0 C 58 2 62 8 60 16 Z" fill="var(--rb-light)" />
          <path d="M60 16 C 72 12 76 4 72 2 C 64 4 60 10 60 16 Z" fill="var(--rb)" />
        </>
      );
    case 4:
      return (
        <>
          <rect x="44" y="20" width="32" height="10" rx="3" fill="var(--rb-dark)" />
          <rect x="50" y="12" width="20" height="9" rx="3" fill="var(--rb-light)" />
        </>
      );
    case 5:
      return (
        <>
          <circle cx="60" cy="18" r="8" fill="var(--rb-light)" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect key={a} x="58.5" y="3" width="3" height="6" rx="1.5" fill="var(--rb-dark)" transform={`rotate(${a} 60 18)`} />
          ))}
        </>
      );
    case 6:
      return (
        <>
          <Studs />
          <path d="M66 4 A 10 10 0 1 0 72 20 A 8 8 0 1 1 66 4 Z" fill="var(--rb-light)" />
        </>
      );
    case 8:
      return (
        <>
          <rect x="58" y="17" width="4" height="13" fill="var(--rb-dark)" />
          <path d="M45 18 C35 18 35 6 45 6 C48 -1 59 -1 63 6 C76 2 83 18 72 20 H45 Z" fill="var(--rb-light)" stroke="var(--rb-dark)" strokeWidth="2" />
        </>
      );
    default:
      return (
        <>
          <rect x="34" y="22" width="52" height="9" rx="3" fill="var(--rb-dark)" />
          <rect x="44" y="12" width="32" height="12" rx="4" fill="var(--rb-light)" />
          <rect x="44" y="16" width="32" height="3" fill="var(--rb-dark)" opacity="0.5" />
        </>
      );
  }
}

function Eyes({ slot, happy }: { slot: number; happy?: boolean | undefined }) {
  if (happy) {
    return (
      <>
        <path d="M44 56 Q 50 48 56 56" stroke="var(--rb-eye)" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M64 56 Q 70 48 76 56" stroke="var(--rb-eye)" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <circle cx="42" cy="61" r="2.5" fill="var(--rb)" opacity="0.7" />
        <circle cx="78" cy="61" r="2.5" fill="var(--rb)" opacity="0.7" />
      </>
    );
  }
  if (slot % 3 === 1) {
    return (
      <>
        <rect x="43" y="50" width="12" height="7" rx="3" fill="var(--rb-eye)" />
        <rect x="65" y="50" width="12" height="7" rx="3" fill="var(--rb-eye)" />
        <path d="M54 61 Q 60 64 66 61" stroke="var(--rb-eye)" strokeWidth="2" fill="none" strokeLinecap="round" />
      </>
    );
  }
  if (slot % 3 === 2) {
    return (
      <>
        <rect x="44" y="48" width="10" height="10" rx="2" fill="var(--rb-eye)" />
        <rect x="66" y="48" width="10" height="10" rx="2" fill="var(--rb-eye)" />
        <rect x="47" y="50" width="3" height="3" fill="var(--rb-face)" />
        <rect x="69" y="50" width="3" height="3" fill="var(--rb-face)" />
        <rect x="55" y="61" width="10" height="2.5" rx="1" fill="var(--rb-eye)" />
      </>
    );
  }
  return (
    <>
      <circle cx="49" cy="53" r="5.5" fill="var(--rb-eye)" />
      <circle cx="71" cy="53" r="5.5" fill="var(--rb-eye)" />
      <circle cx="51" cy="51" r="1.8" fill="var(--rb-face)" />
      <circle cx="73" cy="51" r="1.8" fill="var(--rb-face)" />
      <path d="M54 60 Q 60 65 66 60" stroke="var(--rb-eye)" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  );
}

function Emblem({ slot }: { slot: number }) {
  const c = "var(--rb-light)";
  switch (slot % 4) {
    case 0:
      return (
        <>
          <circle cx="52" cy="103" r="4" fill={c} />
          <circle cx="60" cy="103" r="4" fill="var(--rb)" />
          <circle cx="68" cy="103" r="4" fill={c} />
        </>
      );
    case 1:
      return <path d="M60 95 L63 101 L70 102 L65 107 L66 113 L60 110 L54 113 L55 107 L50 102 L57 101 Z" fill={c} />;
    case 2:
      return (
        <>
          <rect x="49" y="97" width="22" height="4" rx="2" fill={c} />
          <rect x="49" y="104" width="14" height="4" rx="2" fill="var(--rb)" />
        </>
      );
    default:
      return <circle cx="60" cy="103" r="7" fill="none" stroke={c} strokeWidth="3" strokeDasharray="4 3" />;
  }
}

function SkinFace({ skin, happy }: { skin: Exclude<RobotSkin, 'classic'>; happy?: boolean | undefined }) {
  const eye = 'var(--rb-eye)';
  if (skin === 'gamer') return (
    <>
      <rect x="36" y="46" width="48" height="12" rx="6" fill="#22d3ee" opacity="0.9" />
      <rect x="40" y="49" width="16" height="3" rx="1.5" fill="#ecfeff" />
      <path d={happy ? 'M52 61 Q 60 66 68 61' : 'M54 62 H66'} stroke={eye} strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  );
  const smile = <path d="M54 60 Q 60 65 66 60" stroke={eye} strokeWidth="2" fill="none" strokeLinecap="round" />;
  const happyEyes = <>
    <path d="M44 55 Q 50 48 56 55" stroke={eye} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <path d="M64 55 Q 70 48 76 55" stroke={eye} strokeWidth="3.5" fill="none" strokeLinecap="round" />
  </>;
  if (skin === 'feminine') return (
    <>
      {happy ? happyEyes : <>
        <ellipse cx="49" cy="53" rx="5" ry="6" fill={eye} /><ellipse cx="71" cy="53" rx="5" ry="6" fill={eye} />
        <circle cx="51" cy="51" r="1.6" fill="var(--rb-face)" /><circle cx="73" cy="51" r="1.6" fill="var(--rb-face)" />
      </>}
      <path d="M43 47 L41 44 M47 46 L46 43 M51 46.5 L52 43.5" stroke={eye} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M69 46.5 L68 43.5 M73 46 L74 43 M77 47 L79 44" stroke={eye} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="42" cy="61" r="3" fill="#f472b6" opacity="0.55" /><circle cx="78" cy="61" r="3" fill="#f472b6" opacity="0.55" />
      <path d="M55 60 Q 60 64 65 60" stroke="#e11d48" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </>
  );
  if (skin === 'masculine') return (
    <>
      <rect x="42" y="45" width="14" height="3" rx="1" fill={eye} transform="rotate(8 49 46)" />
      <rect x="64" y="45" width="14" height="3" rx="1" fill={eye} transform="rotate(-8 71 46)" />
      {happy ? happyEyes : <><rect x="45" y="51" width="9" height="6" rx="1.5" fill={eye} /><rect x="66" y="51" width="9" height="6" rx="1.5" fill={eye} /></>}
      <path d="M53 61 Q 60 63 67 60" stroke={eye} strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </>
  );
  return (
    <>
      {happy ? happyEyes : <>
        <circle cx="49" cy="53" r="7" fill={eye} /><circle cx="71" cy="53" r="7" fill={eye} />
        <circle cx="52" cy="50" r="2.6" fill="var(--rb-face)" /><circle cx="74" cy="50" r="2.6" fill="var(--rb-face)" />
        <circle cx="47" cy="56" r="1.2" fill="var(--rb-face)" /><circle cx="69" cy="56" r="1.2" fill="var(--rb-face)" />
      </>}
      <circle cx="40" cy="62" r="3" fill="#fb7185" opacity="0.5" /><circle cx="80" cy="62" r="3" fill="#fb7185" opacity="0.5" />
      {smile}
    </>
  );
}

function Accessory({ kind }: { kind: RobotAccessory }) {
  switch (kind) {
    case 'bow': return <g><path d="M80 30 L64 19 L64 41 Z M80 30 L96 19 L96 41 Z" fill="#ec4899" stroke="#fdf2f8" strokeWidth="1.5" /><circle cx="78" cy="30" r="4" fill="#be185d" /></g>;
    case 'cap': return <g><path d="M30 34 C 30 14 90 14 90 34 Z" fill="#1e3a8a" /><rect x="60" y="30" width="44" height="6" rx="3" fill="#1e40af" /><circle cx="60" cy="17" r="3" fill="#93c5fd" /></g>;
    case 'crown': return <g><path d="M36 32 L38 12 L49 22 L60 8 L71 22 L82 12 L84 32 Z" fill="#facc15" stroke="#a16207" strokeWidth="1.5" /><circle cx="60" cy="24" r="3" fill="#dc2626" /><circle cx="46" cy="27" r="2" fill="#2563eb" /><circle cx="74" cy="27" r="2" fill="#16a34a" /></g>;
    case 'glasses': return <g fill="none" stroke="#f8fafc" strokeWidth="2.5"><circle cx="49" cy="53" r="8.5" /><circle cx="71" cy="53" r="8.5" /><path d="M57 53 H63" /></g>;
    case 'heart': return <path d="M60 112 C 46 102 48 92 55 93 C 58 93 60 96 60 97 C 60 96 62 93 65 93 C 72 92 74 102 60 112 Z" fill="#f43f5e" stroke="#fff1f2" strokeWidth="1" />;
    case 'flower': return <g>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="34" cy="26" rx="4" ry="7" fill="#f9a8d4" transform={`rotate(${a} 34 32)`} />)}<circle cx="34" cy="32" r="4" fill="#facc15" /></g>;
    case 'headphones': return <g><path d="M24 52 C 24 12 96 12 96 52" fill="none" stroke="#111827" strokeWidth="5" strokeLinecap="round" /><rect x="16" y="42" width="12" height="22" rx="5" fill="#ef4444" /><rect x="92" y="42" width="12" height="22" rx="5" fill="#ef4444" /></g>;
    default: return null;
  }
}

function ReactionFace({ reaction }: { reaction: Exclude<GiftReaction, 'celebrate'> }) {
  const eye = 'var(--rb-eye)';
  const heart = (x: number) => <path d={`M${x} 58 C ${x - 9} 52 ${x - 7} 45 ${x - 3} 46 C ${x - 1} 46 ${x} 48 ${x} 49 C ${x} 48 ${x + 1} 46 ${x + 3} 46 C ${x + 7} 45 ${x + 9} 52 ${x} 58 Z`} fill="#f43f5e" />;
  if (reaction === 'love') return <>{heart(49)}{heart(71)}<path d="M53 61 Q 60 66 67 61" stroke={eye} strokeWidth="2" fill="none" strokeLinecap="round" /></>;
  if (reaction === 'wink') return <>
    <circle cx="49" cy="53" r="5" fill={eye} />
    <path d="M65 54 Q 71 49 77 54" stroke={eye} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <path d="M53 60 Q 61 65 68 59" stroke={eye} strokeWidth="2.2" fill="none" strokeLinecap="round" />
  </>;
  return <>
    <path d="M44 55 Q 50 49 56 55" stroke={eye} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <path d="M64 55 Q 70 49 76 55" stroke={eye} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <ellipse cx="60" cy="61.5" rx="3" ry="2.6" fill="#e11d48" />
    <circle cx="42" cy="60" r="3" fill="#f472b6" opacity="0.6" /><circle cx="78" cy="60" r="3" fill="#f472b6" opacity="0.6" />
  </>;
}
