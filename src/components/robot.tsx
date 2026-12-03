type Props = { slot: number; className?: string; happy?: boolean };

// Original block-toy robots drawn as SVG; colours come from the .robot-<key> token classes.
export function Robot({ slot, className, happy }: Props) {
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden="true">
      {/* antenna / top detail */}
      <Top slot={slot} />
      {/* head */}
      <rect x="28" y="30" width="64" height="44" rx="8" fill="var(--rb)" />
      <rect x="28" y="30" width="64" height="10" rx="5" fill="var(--rb-light)" opacity="0.55" />
      <rect x="20" y="44" width="8" height="16" rx="3" fill="var(--rb-dark)" />
      <rect x="92" y="44" width="8" height="16" rx="3" fill="var(--rb-dark)" />
      {/* face screen */}
      <rect x="36" y="42" width="48" height="24" rx="6" fill="var(--rb-face)" />
      <Eyes slot={slot} happy={happy} />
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
