import { SHOP } from '@/lib/economy';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { BedDouble, Bot, BriefcaseBusiness, Flame, Flower2, Home, LoaderCircle, Moon, Waves, Baby, Refrigerator, Sofa, Telescope, Wine } from 'lucide-react';
import { MiniAvatar } from '@/components/mini-avatar';
import { Robot } from '@/components/robot';
import { Button } from '@/components/ui/button';
import type { AvatarLook } from '@/lib/avatars';
import { ROBOTS, resolveStyle } from '@/lib/robots';
import { formatRoomActivity, GESTURES, getRoomSpot, LOCKED_AREAS, ROOM_AREAS, ROOM_SPOTS, resolveRoomSpot, spotArea, type RoomArea, type RoomSpot } from '@/lib/room';

const SPOT_ICONS: Record<RoomSpot, LucideIcon> = {
  big_pool: Waves,
  sunbed: Flower2,
  pool_bar: Wine,
  mansion_door: Home,
  bed: BedDouble,
  desk: BriefcaseBusiness,
  sofa: Sofa,
  kitchen: Refrigerator,
  shelf: Bot,
  hammock: Moon,
  telescope: Telescope,
  moon_table: Wine,
  garden: Flower2,
  grill: Flame,
  swing: Baby,
  pool: Waves,
  pet_house: Home,
};

type SavedStyle = { owner_id: string; slot: number; nickname: string; skin: string; accessory: string };
type SavedPosition = { owner_id: string; spot: string; updated_at: string };
type Person = { id: string; name: string; look: AvatarLook; customized: boolean; position?: SavedPosition };

function Furniture({ spot, selected, busy, onMove, children, hit }: {
  spot: RoomSpot;
  selected: boolean;
  busy: boolean;
  onMove: (spot: RoomSpot) => void;
  children: ReactNode;
  hit: { x: number; y: number; width: number; height: number };
}) {
  const config = getRoomSpot(spot);
  function keyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!busy) onMove(spot);
    }
  }
  return <g
    className={`room-furniture ${selected ? 'selected' : ''}`}
    role="button"
    tabIndex={0}
    aria-label={`${config.label}: ${config.status}`}
    aria-pressed={selected}
    aria-disabled={busy}
    onClick={() => { if (!busy) onMove(spot); }}
    onKeyDown={keyDown}
  >
    {children}
    <rect className="room-hit" {...hit} rx="14" />
  </g>;
}

/** Interactive room: furniture and the accessible controls save the same self-declared position. */
export function CoupleRoom({ uid, myLook, partnerLook, myName, partnerName, partnerCustomized, positions, styles, busy, onMove, bubbles = {}, burst, togetherLabel, spooning = false, movie = false, unlocked = [], pet, framePhoto, decorLayout = {}, onDecorMove, children }: {
  decorLayout?: Record<string, { x: number; y: number }>;
  onDecorMove?: (item: string, x: number, y: number) => void;
  framePhoto?: string | null | undefined;
  movie?: boolean;
  unlocked?: string[];
  pet?: { emoji: string; title: string } | undefined;
  uid: string;
  myLook: AvatarLook;
  partnerLook: AvatarLook;
  myName: string;
  partnerName: string;
  partnerCustomized: boolean;
  positions: SavedPosition[];
  styles: SavedStyle[];
  busy: RoomSpot | null;
  onMove: (spot: RoomSpot) => void;
  bubbles?: { me?: string | undefined; partner?: string | undefined };
  burst?: { key: number; emoji: string; target: 'me' | 'partner' };
  togetherLabel?: string | undefined;
  spooning?: boolean;
  children?: ReactNode;
}) {
  const myPosition = positions.find(p => p.owner_id === uid);
  const partnerPosition = positions.find(p => p.owner_id !== uid);
  const people: Person[] = [
    { id: uid, name: myName, look: myLook, customized: true, ...(myPosition ? { position: myPosition } : {}) },
    { id: 'partner', name: partnerName, look: partnerLook, customized: partnerCustomized, ...(partnerPosition ? { position: partnerPosition } : {}) },
  ];
  const mySpot = resolveRoomSpot(myPosition?.spot);
  const sameSpot = !!myPosition && !!partnerPosition && resolveRoomSpot(partnerPosition.spot) === mySpot;
  const [area, setArea] = useState<RoomArea>(spotArea(mySpot));
  useEffect(() => { setArea(spotArea(mySpot)); }, [mySpot]);
  // A kiss, hug or cuddle brings both avatars together for a moment, visiting the receiver's spot when apart.
  const [gesture, setGesture] = useState<{ kind: 'kiss' | 'hug' | 'cuddle'; spot: RoomSpot; target: 'me' | 'partner' }>();
  useEffect(() => {
    const kind = burst ? GESTURES[burst.emoji] : undefined;
    if (!burst || !kind || !myPosition || !partnerPosition) return;
    const spot = sameSpot ? mySpot : resolveRoomSpot(burst.target === 'me' ? myPosition.spot : partnerPosition.spot);
    setGesture({ kind, spot, target: burst.target });
    setArea(spotArea(spot));
    const t = setTimeout(() => setGesture(undefined), 3200);
    return () => clearTimeout(t);
  }, [burst?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const spotsUsed = new Set(people.filter(p => p.position).map(p => resolveRoomSpot(gesture ? gesture.spot : p.position!.spot)));
  const pairSpot = gesture ? gesture.spot : sameSpot ? mySpot : null;
  const sceneRef = useRef<HTMLDivElement>(null);
  const [arranging, setArranging] = useState(false);
  const [drag, setDrag] = useState<{ key: string; x: number; y: number }>();
  const scenePoint = (e: { clientX: number; clientY: number }) => {
    const r = sceneRef.current!.getBoundingClientRect();
    return { x: Math.min(96, Math.max(4, ((e.clientX - r.left) / r.width) * 100)), y: Math.min(96, Math.max(4, ((e.clientY - r.top) / r.height) * 100)) };
  };
  const isAreaLocked = (key: RoomArea) => { const item = LOCKED_AREAS[key]; return !!item && !unlocked.includes(item); };

  return <div className="room-layout">
    <div>
      <div className="room-area-tabs" role="tablist" aria-label="Cômodos">
        {ROOM_AREAS.map(a => <button key={a.key} type="button" role="tab" aria-selected={area === a.key} className={area === a.key ? 'active' : ''} onClick={() => setArea(a.key)}>
          {isAreaLocked(a.key) && <span aria-label="bloqueado">🔒</span>}{a.label}
          {people.filter(p => p.position && spotArea(p.position.spot) === a.key).map(p => <span key={p.id} className="room-area-dot" title={`${p.name} está aqui`}>{p.name.slice(0, 1)}</span>)}
        </button>)}
      </div>
      <div ref={sceneRef} className={`room-scene area-${area} ${arranging ? 'arranging' : ''}`}>
        <svg className="room-scene-art" viewBox="0 0 960 620" role="group" aria-label={area === 'quarto' ? 'Quartinho virtual interativo do casal' : area === 'varanda' ? 'Varanda das Estrelas do casal' : area === 'mansao' ? 'Mansão com piscina do casal' : 'Quintal do casal'}>
          {area === 'quarto' ? <><rect width="960" height="620" className="room-wall" />
          <rect y="398" width="960" height="222" className="room-floor" />
          <path d="M0 398 H960" className="room-baseboard" />
          <path d="M0 620 L480 398 L960 620" className="room-floor-line" />
          <g aria-hidden="true">
            <rect x="54" y="64" width="218" height="190" rx="10" className="room-window-frame" />
            <rect x="66" y="76" width="194" height="166" rx="4" className="room-window" />
            <path d="M163 76 V242 M66 159 H260" className="room-window-bars" />
            <circle cx="210" cy="116" r="24" className="room-moon" />
            <circle cx="105" cy="111" r="2" className="room-star" /><circle cx="135" cy="133" r="2" className="room-star" /><circle cx="227" cy="194" r="2" className="room-star" />
            <path d="M38 274 H288" className="room-wall-detail" />
            <ellipse cx="480" cy="530" rx="180" ry="48" className="room-rug" />
            <ellipse cx="480" cy="530" rx="142" ry="31" className="room-rug-inner" />
          </g>

          <Furniture spot="shelf" selected={mySpot === 'shelf'} busy={busy !== null} onMove={onMove} hit={{ x: 337, y: 77, width: 286, height: 185 }}>
            <rect x="355" y="208" width="250" height="16" rx="5" className="room-wood" />
            <path d="M378 224 L368 245 H386 L394 224 M566 224 L574 245 H592 L582 224" className="room-wood-dark" />
            <rect x="354" y="96" width="252" height="112" rx="12" className="room-shelf-back" />
            <foreignObject x="374" y="109" width="212" height="94" style={{ pointerEvents: 'none' }}>
              <div className="room-shelf-toys">
                {ROBOTS.slice(0, 5).map(robot => {
                  const style = styles.find(s => s.owner_id === uid && s.slot === robot.slot) ?? styles.find(s => s.slot === robot.slot);
                  return <div key={robot.slot} className={`robot-${robot.key}`}><Robot slot={robot.slot} {...resolveStyle(robot, style)} /></div>;
                })}
              </div>
            </foreignObject>
          </Furniture>

          <Furniture spot="kitchen" selected={mySpot === 'kitchen'} busy={busy !== null} onMove={onMove} hit={{ x: 742, y: 51, width: 181, height: 253 }}>
            <rect x="766" y="68" width="136" height="224" rx="13" className="room-fridge-inside" />
            <path d="M776 120 H892 M776 180 H892 M776 240 H892" className="room-fridge-shelf" />
            <rect x="786" y="98" width="14" height="22" rx="4" className="room-fridge-food a" /><circle cx="830" cy="170" r="9" className="room-fridge-food b" /><rect x="852" y="222" width="26" height="18" rx="4" className="room-fridge-food c" />
            <g className={`room-fridge-door ${spotsUsed.has('kitchen') ? 'open' : ''}`}>
            <rect x="766" y="68" width="136" height="224" rx="13" className="room-fridge" />
            <path d="M766 145 H902" className="room-fridge-line" />
            <rect x="781" y="91" width="6" height="37" rx="3" className="room-metal" />
            <rect x="781" y="163" width="6" height="54" rx="3" className="room-metal" />
            <rect x="821" y="91" width="43" height="37" rx="3" className="room-note" transform="rotate(-5 842 109)" />
            <path d="M830 103 H853 M830 111 H849" className="room-note-line" />
            <circle cx="843" cy="94" r="4" className="room-magnet" />
            </g>
            <rect x="747" y="278" width="174" height="19" rx="5" className="room-wood" />
          </Furniture>

          <Furniture spot="bed" selected={mySpot === 'bed'} busy={busy !== null} onMove={onMove} hit={{ x: 40, y: 285, width: 298, height: 248 }}>
            <rect x="60" y="307" width="41" height="186" rx="12" className="room-wood-dark" />
            <rect x="69" y="350" width="249" height="137" rx="20" className="room-bed-base" />
            <rect x="82" y="335" width="230" height="104" rx="21" className="room-bedding" />
            <rect x="91" y="346" width="77" height="43" rx="16" className="room-pillow" />
            <path d="M184 338 Q240 359 311 343 V438 H184 Z" className="room-blanket" />
            <path d="M198 366 Q249 382 298 366" className="room-blanket-line" />
            <rect x="76" y="480" width="18" height="32" rx="5" className="room-wood-dark" /><rect x="288" y="480" width="18" height="32" rx="5" className="room-wood-dark" />
          </Furniture>

          <Furniture spot="sofa" selected={mySpot === 'sofa'} busy={busy !== null} onMove={onMove} hit={{ x: 331, y: 319, width: 305, height: 209 }}>
            <rect x="361" y="345" width="245" height="121" rx="31" className="room-sofa-back" />
            <rect x="348" y="402" width="271" height="85" rx="25" className="room-sofa" />
            <rect x="363" y="410" width="112" height="54" rx="17" className="room-sofa-seat" /><rect x="488" y="410" width="112" height="54" rx="17" className="room-sofa-seat" />
            <rect x="342" y="386" width="39" height="99" rx="18" className="room-sofa-arm" /><rect x="588" y="386" width="39" height="18" rx="9" className="room-sofa-arm" />
            <rect x="588" y="386" width="39" height="99" rx="18" className="room-sofa-arm" />
            <path d="M384 361 Q412 342 438 366 L425 399 H387 Z" className="room-cushion" />
            <rect x="362" y="480" width="18" height="28" rx="5" className="room-wood-dark" /><rect x="588" y="480" width="18" height="28" rx="5" className="room-wood-dark" />
          </Furniture>

          <Furniture spot="desk" selected={mySpot === 'desk'} busy={busy !== null} onMove={onMove} hit={{ x: 652, y: 285, width: 277, height: 250 }}>
            <rect x="677" y="391" width="226" height="22" rx="7" className="room-wood" />
            <rect x="691" y="410" width="17" height="99" rx="5" className="room-wood-dark" /><rect x="872" y="410" width="17" height="99" rx="5" className="room-wood-dark" />
            <rect x="733" y="326" width="112" height="63" rx="7" className="room-screen" />
            <rect x="742" y="335" width="94" height="43" rx="3" className="room-screen-light" />
            <path d="M789 389 V399 M759 400 H819" className="room-metal-line" />
            <path d="M865 389 V345 Q865 324 885 324 Q905 324 905 345" className="room-lamp-line" />
            <path d="M887 319 H916 L906 341 H883 Z" className="room-lamp" />
            <circle cx="878" cy="390" r="10" className="room-lamp-base" />
            <rect x="714" y="397" width="93" height="7" rx="3" className="room-keyboard" />
          </Furniture>
        </> : area === 'varanda' ? <><g>
            <rect width="960" height="620" className="balcony-sky" />
            {[[80,60],[160,140],[260,50],[340,110],[430,70],[520,150],[610,40],[700,120],[820,70],[900,150],[120,220],[600,230],[380,200]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" className="balcony-star" />)}
            <circle cx="830" cy="110" r="48" className="room-moon" />
            <path d="M300 90 L340 110 L380 95 L420 130" className="balcony-constellation" />
            <rect y="430" width="960" height="190" className="balcony-deck" />
            <path d="M0 470 H960 M0 520 H960 M0 570 H960" className="balcony-deck-line" />
            <rect y="380" width="960" height="12" className="room-wood" />
            {Array.from({ length: 25 }, (_, i) => <rect key={i} x={i * 40 + 10} y="392" width="7" height="44" className="room-wood-dark" />)}
            <path d="M0 30 Q240 70 480 30 T960 30" className="balcony-lights-wire" />
            {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={i * 62 + 20} cy={44 + (i % 2) * 8} r="6" className="balcony-light" />)}
          </g>

          <Furniture spot="garden" selected={mySpot === 'garden'} busy={busy !== null} onMove={onMove} hit={{ x: 10, y: 430, width: 190, height: 180 }}>
            <rect x="30" y="520" width="60" height="60" rx="8" className="balcony-pot" />
            <rect x="110" y="530" width="56" height="50" rx="8" className="balcony-pot" />
            <path d="M60 520 Q40 470 60 450 Q80 470 60 520 M60 520 Q90 480 100 470 M138 530 Q120 490 138 470 Q156 490 138 530" className="balcony-leaf" />
            <circle cx="60" cy="450" r="9" className="balcony-flower" /><circle cx="138" cy="470" r="9" className="balcony-flower" />
          </Furniture>

          <Furniture spot="hammock" selected={mySpot === 'hammock'} busy={busy !== null} onMove={onMove} hit={{ x: 110, y: 200, width: 360, height: 230 }}>
            <path d="M130 210 V430 M450 210 V430" className="room-wood-dark balcony-post" />
            <path d="M130 240 Q290 400 450 240" className="balcony-rope" />
            <path d="M140 250 Q290 420 440 250 Q290 380 140 250 Z" className="balcony-hammock" />
          </Furniture>

          <Furniture spot="moon_table" selected={mySpot === 'moon_table'} busy={busy !== null} onMove={onMove} hit={{ x: 410, y: 440, width: 200, height: 170 }}>
            <ellipse cx="510" cy="500" rx="80" ry="18" className="room-wood" />
            <rect x="503" y="500" width="14" height="80" className="room-wood-dark" />
            <path d="M480 470 V492 M478 470 Q482 460 486 470 M535 466 V492 M533 466 Q537 456 541 466" className="balcony-glass" />
            <rect x="504" y="470" width="12" height="20" rx="4" className="balcony-candle" /><circle cx="510" cy="464" r="5" className="balcony-flame" />
          </Furniture>

          <Furniture spot="telescope" selected={mySpot === 'telescope'} busy={busy !== null} onMove={onMove} hit={{ x: 640, y: 220, width: 270, height: 250 }}>
            <rect x="680" y="270" width="160" height="34" rx="14" className="room-metal balcony-scope" transform="rotate(-25 760 287)" />
            <path d="M760 300 L720 440 M760 300 L800 440 M760 300 V440" className="room-metal-line balcony-tripod" />
          </Furniture>
        </> : area === 'mansao' ? <><g>
            <rect width="960" height="620" className="mansion-sky" />
            <circle cx="860" cy="80" r="40" className="yard-sun" />
            <ellipse cx="200" cy="70" rx="80" ry="22" className="yard-cloud" />
            <path d="M0 360 Q120 330 200 345 L200 380 H0 Z" className="mansion-palm-bush" />
            <path d="M70 380 Q60 260 90 170" className="mansion-palm-trunk" /><path d="M90 170 Q40 150 10 190 M90 170 Q130 140 170 170 M90 170 Q70 120 40 110 M90 170 Q120 120 150 115" className="mansion-palm-leaf" />
            <rect x="740" y="160" width="190" height="240" className="mansion-wing" />
            <rect y="400" width="960" height="220" className="mansion-deck" />
            <path d="M0 450 H960 M0 500 H960 M0 560 H960" className="balcony-deck-line" />
          </g>
          <Furniture spot="mansion_door" selected={mySpot === 'mansion_door'} busy={busy !== null} onMove={onMove} hit={{ x: 250, y: 90, width: 470, height: 310 }}>
            <rect x="270" y="170" width="430" height="230" className="mansion-house" />
            <rect x="250" y="150" width="470" height="26" className="mansion-roof" />
            <rect x="360" y="100" width="250" height="56" className="mansion-house" /><rect x="350" y="90" width="270" height="14" className="mansion-roof" />
            {[[290,200],[580,200],[290,290],[580,290],[385,115],[505,115]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="100" height={y === 115 ? 32 : 70} rx="4" className="mansion-glass" />)}
            <rect x="440" y="300" width="90" height="100" rx="4" className="mansion-door" />
          </Furniture>
          <Furniture spot="big_pool" selected={mySpot === 'big_pool'} busy={busy !== null} onMove={onMove} hit={{ x: 260, y: 420, width: 520, height: 190 }}>
            <rect x="280" y="440" width="480" height="150" rx="20" className="yard-pool-rim" />
            <rect x="296" y="454" width="448" height="122" rx="14" className="mansion-pool" />
            <path d="M320 490 Q350 478 380 490 T440 490 T500 490 M560 540 Q590 528 620 540 T680 540" className="yard-wave" />
            <circle cx="660" cy="490" r="20" className="mansion-float" /><circle cx="660" cy="490" r="9" className="mansion-pool" />
          </Furniture>
          <Furniture spot="sunbed" selected={mySpot === 'sunbed'} busy={busy !== null} onMove={onMove} hit={{ x: 10, y: 380, width: 240, height: 230 }}>
            <path d="M120 300 V470" className="room-metal-line" /><path d="M40 320 Q120 270 200 320 Z" className="mansion-umbrella" />
            <rect x="30" y="500" width="90" height="22" rx="6" className="mansion-sunbed" /><path d="M30 500 L20 470" className="mansion-sunbed-back" />
            <rect x="130" y="520" width="90" height="22" rx="6" className="mansion-sunbed" /><path d="M130 520 L120 490" className="mansion-sunbed-back" />
          </Furniture>
          <Furniture spot="pool_bar" selected={mySpot === 'pool_bar'} busy={busy !== null} onMove={onMove} hit={{ x: 780, y: 380, width: 175, height: 200 }}>
            <path d="M790 420 L870 380 L950 420 Z" className="mansion-umbrella" />
            <rect x="800" y="440" width="140" height="80" rx="8" className="room-wood" />
            <path d="M830 432 V420 M828 420 Q832 410 836 420 M900 432 V418 M898 418 Q902 408 906 418" className="balcony-glass" />
          </Furniture>
        </> : <><g>
            <rect width="960" height="620" className="yard-sky" />
            <circle cx="120" cy="90" r="46" className="yard-sun" />
            <ellipse cx="300" cy="110" rx="70" ry="22" className="yard-cloud" /><ellipse cx="700" cy="80" rx="90" ry="26" className="yard-cloud" />
            <rect y="300" width="960" height="320" className="yard-grass" />
            <path d="M0 300 Q480 270 960 300" className="yard-hill" />
            {Array.from({ length: 20 }, (_, i) => <rect key={i} x={i * 50} y="250" width="30" height="60" rx="6" className="yard-fence" />)}
            <rect y="270" width="960" height="8" className="yard-fence" />
          </g>
          <Furniture spot="grill" selected={mySpot === 'grill'} busy={busy !== null} onMove={onMove} hit={{ x: 40, y: 300, width: 210, height: 160 }}>
            <rect x="80" y="350" width="120" height="60" rx="10" className="yard-grill" />
            <path d="M90 410 L80 450 M190 410 L200 450" className="room-metal-line" />
            <path d="M110 340 Q115 320 110 300 M140 340 Q145 315 140 290 M170 340 Q175 320 170 300" className="yard-smoke" />
          </Furniture>
          <Furniture spot="swing" selected={mySpot === 'swing'} busy={busy !== null} onMove={onMove} hit={{ x: 300, y: 150, width: 220, height: 280 }}>
            <path d="M320 420 L360 170 L460 170 L500 420" className="yard-frame" />
            <path d="M385 170 V360 M435 170 V360" className="balcony-rope" />
            <rect x="375" y="358" width="70" height="12" rx="4" className="room-wood" />
          </Furniture>
          <Furniture spot="pool" selected={mySpot === 'pool'} busy={busy !== null} onMove={onMove} hit={{ x: 520, y: 440, width: 280, height: 170 }}>
            <ellipse cx="660" cy="530" rx="130" ry="50" className="yard-pool-rim" />
            <ellipse cx="660" cy="530" rx="112" ry="38" className="yard-pool" />
            <path d="M600 525 Q620 515 640 525 T680 525 T720 525" className="yard-wave" />
          </Furniture>
          <Furniture spot="pet_house" selected={mySpot === 'pet_house'} busy={busy !== null} onMove={onMove} hit={{ x: 780, y: 300, width: 170, height: 180 }}>
            <path d="M800 380 L860 320 L920 380 Z" className="yard-roof" />
            <rect x="810" y="378" width="100" height="80" className="yard-house" />
            <path d="M845 458 V420 Q860 400 875 420 V458 Z" className="yard-door" />
          </Furniture>
        </>}
        </svg>

        {people.map((person, index) => {
          const spot = getRoomSpot(gesture && person.position ? gesture.spot : person.position?.spot);
          if (spot.area !== area) return null;
          const paired = !!person.position && pairSpot === spot.key;
          const lying = !!person.position && spot.key === 'bed';
          const g = paired ? gesture?.kind : undefined;
          // Lying: head on the pillow, side by side; spooning or a gesture in bed brings them close together.
          const close = paired && (spooning || !!g);
          const gap = g === 'kiss' ? 3.4 : g === 'hug' ? 2.6 : g === 'cuddle' ? 3.8 : 8;
          const inHammock = !!person.position && spot.key === 'hammock' && !g;
          const left = inHammock ? (paired ? (index === 0 ? 25 : 35) : 30) : lying ? (close ? (index === 0 ? 20.5 : 22) : 21) : spot.x + (paired ? (index === 0 ? -gap : gap) : 0);
          const top = inHammock ? (paired ? (index === 0 ? 47 : 48) : 49) : lying ? (close ? (index === 0 ? 59.5 : 64.5) : paired ? (index === 0 ? 58 : 67) : 62) : spot.y;
          const receiver = g && gesture?.target === (index === 0 ? 'me' : 'partner');
          const gesturePose = g === 'kiss' ? `kissing kiss-${index === 0 ? 'left' : 'right'}` : g === 'hug' ? `hugging hug-${index === 0 ? 'left' : 'right'}` : g === 'cuddle' ? `cuddling ${receiver ? 'cuddle-receiver' : `cuddle-giver cuddle-${index === 0 ? 'left' : 'right'}`}` : '';
          const sitting = !!person.position && spot.key === 'sofa';
          const pose = lying ? (spooning ? 'lying spoon' : 'lying') : g ? `${gesturePose}${sitting ? ' sitting' : ''}` : inHammock ? `in-hammock ${paired ? `hammock-${index}` : ''}` : sitting ? 'sitting' : spot.key === 'garden' && person.position ? 'watering' : spot.key === 'swing' ? 'swinging' : '';
          return <figure
            key={person.id}
            className={`room-person ${pose} ${person.customized ? '' : 'not-customized'}`}
            style={{ left: `${left}%`, top: `${top}%`, zIndex: lying && spooning ? 3 - index : undefined }}
          >
            {(index === 0 ? bubbles.me : bubbles.partner) && <div className="room-bubble" role="status">{index === 0 ? bubbles.me : bubbles.partner}</div>}
            {burst && !g && burst.target === (index === 0 ? 'me' : 'partner') && <div key={burst.key} className="room-burst" aria-hidden="true"><span>{burst.emoji}</span><span>💗</span><span>{burst.emoji}</span></div>}
            {g === 'cuddle' && receiver && <div className="room-cuddle-hand" aria-hidden="true">✋</div>}
            {pose === 'watering' && <div className="room-watering" aria-hidden="true"><svg className="can" viewBox="0 0 40 30"><path d="M8 10 H26 V26 H8 Z" fill="#5fb3d9" stroke="#2c6f8f" stroke-width="2"/><path d="M26 14 L38 6" stroke="#2c6f8f" stroke-width="3"/><path d="M10 10 Q17 0 24 10" fill="none" stroke="#2c6f8f" stroke-width="2"/></svg><i /><i /><i /><i /></div>}
            <MiniAvatar look={person.look} title={`Avatar de ${person.name}`} mood={g === 'kiss' ? 'kiss' : g === 'cuddle' && receiver ? 'sleep' : spooning && lying ? 'sleep' : 'default'} />
            <figcaption>{person.name}</figcaption>
          </figure>;
        })}
        {/* Front layers drawn over the avatars: hammock fabric and sofa seat, so they sit inside the furniture. */}
        <svg className="room-front" viewBox="0 0 960 620" aria-hidden="true">
          {area === 'varanda' && spotsUsed.has('hammock') && <path d="M150 300 Q290 430 430 300 Q290 392 150 300 Z" className="balcony-hammock front" />}
          {area === 'quarto' && spotsUsed.has('sofa') && <><rect x="348" y="436" width="271" height="51" rx="22" className="room-sofa" /><rect x="342" y="400" width="39" height="85" rx="18" className="room-sofa-arm" /><rect x="588" y="400" width="39" height="85" rx="18" className="room-sofa-arm" /></>}
          {area === 'varanda' && spotsUsed.has('garden') && <g className="room-plants-glow"><circle cx="60" cy="450" r="16" /><circle cx="138" cy="470" r="16" /></g>}
        </svg>
        {movie && area === 'quarto' && <><div className="room-tv" aria-hidden="true"><span>🎬</span></div><div className="room-tv-light" aria-hidden="true" /><div className="room-popcorn" aria-hidden="true">🍿</div></>}
        {SHOP.filter(d => d.kind === 'decor' && d.area === area && unlocked.includes(d.key)).map(d => { const pos = drag?.key === d.key ? drag : decorLayout[d.key] ?? { x: d.x ?? 50, y: d.y ?? 50 }; return <div key={d.key} className={`room-decor ${drag?.key === d.key ? 'dragging' : ''}`} style={{ left: `${pos.x}%`, top: `${pos.y}%` }} role="img" aria-label={arranging ? `Arrastar ${d.title}` : d.title}
          onPointerDown={arranging ? e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ key: d.key, ...scenePoint(e) }); } : undefined}
          onPointerMove={arranging ? e => { if (drag?.key === d.key) setDrag({ key: d.key, ...scenePoint(e) }); } : undefined}
          onPointerUp={arranging ? () => { if (drag?.key === d.key) { onDecorMove?.(d.key, drag.x, drag.y); setDrag(undefined); } } : undefined}>{d.key === 'decor_frame' && framePhoto ? <span className="room-frame-photo"><img src={framePhoto} alt="Foto do casal" /></span> : d.emoji}</div>; })}
        {pet && <RoomPet key={area} pet={pet} area={area} />}
        {onDecorMove && unlocked.some(k => SHOP.some(d => d.key === k && d.kind === 'decor' && d.area === area)) && <button type="button" className="room-arrange-toggle" aria-pressed={arranging} onClick={() => setArranging(v => !v)}>{arranging ? '✓ Pronto' : '✋ Arrumar enfeites'}</button>}
        {arranging && <p className="room-arrange-hint">Arraste os enfeites para onde quiserem. Seu par vê a nova arrumação.</p>}
        {area === 'quarto' && people.some(p => p.position && getRoomSpot(gesture ? gesture.spot : p.position.spot).key === 'bed') && <div className="room-blanket-over" aria-hidden="true" />}
        {spooning && !gesture && <div className="room-zzz" aria-hidden="true"><span>z</span><span>z</span><span>Z</span></div>}
        {gesture && pairSpot && spotArea(pairSpot) === area && <div className="room-kiss-hearts" style={{ left: `${getRoomSpot(pairSpot).x}%`, top: `${getRoomSpot(pairSpot).y - 20}%` }} aria-hidden="true">{gesture.kind === 'kiss' ? <><span>💋</span><span>💗</span><span>💞</span></> : gesture.kind === 'hug' ? <><span>🤗</span><span>💞</span><span>💗</span></> : <><span>💆</span><span>✨</span><span>💗</span></>}</div>}
        {!gesture && sameSpot && spotArea(mySpot) === area && myPosition && partnerPosition && togetherLabel && <div className="room-together" style={{ left: `${getRoomSpot(mySpot).x}%`, top: `${getRoomSpot(mySpot).y + 5}%` }}>💞 {togetherLabel}</div>}
        {isAreaLocked(area) && <div className="room-locked"><p>🔒 {area === 'mansao' ? 'A Mansão ainda está fechada' : 'O Quintal ainda está fechado'}</p><small>Completem missões, juntem moedinhas e comprem na lojinha do casal logo abaixo.</small></div>}
      </div>
      <p className="room-scene-caption">Toque em um móvel para mudar seu boneco de lugar. Seu par vê a última posição que você salvou.</p>
    </div>

    <aside className="room-sidebar" aria-label="Posições do casal">
      {children}
      <section className="room-panel">
        <p className="eyebrow">NO QUARTINHO</p>
        <div className="room-presence-list">
          {people.map(person => {
            const saved = person.position;
            const config = getRoomSpot(saved?.spot);
            const Icon = SPOT_ICONS[config.key];
            return <div className="room-presence" key={person.id}>
              <Icon size={19} />
              <div><strong>{person.name}</strong><p>{saved ? config.status : 'Ainda não escolheu um lugar'}</p><small>{formatRoomActivity(saved?.updated_at)}</small></div>
            </div>;
          })}
        </div>
      </section>
      <section className="room-panel">
        <h2>Onde você está?</h2>
        <p className="form-note">Escolha uma atividade para compartilhar com seu par.</p>
        <div className="room-controls">
          {ROOM_SPOTS.filter(spot => spot.area === area && !isAreaLocked(spot.area)).map(spot => {
            const Icon = SPOT_ICONS[spot.key];
            const loading = busy === spot.key;
            return <Button key={spot.key} variant={mySpot === spot.key ? 'default' : 'outline'} aria-pressed={mySpot === spot.key} disabled={busy !== null} onClick={() => onMove(spot.key)}>
              {loading ? <LoaderCircle className="animate-spin" /> : <Icon />}<span>{spot.label}</span><small>{spot.status}</small>
            </Button>;
          })}
        </div>
      </section>
    </aside>
  </div>;
}

const PET_ACTIONS = [
  { key: 'walk', label: 'passeando', fx: '' },
  { key: 'sit', label: 'sentadinho', fx: '' },
  { key: 'sleep', label: 'cochilando', fx: '💤' },
  { key: 'sniff', label: 'farejando', fx: '👃' },
  { key: 'play', label: 'brincando', fx: '🎾' },
  { key: 'happy', label: 'abanando o rabo', fx: '💛' },
] as const;
type PetAction = (typeof PET_ACTIONS)[number]['key'];

/** The pet wanders on its own: picks a spot, then a mood; tapping it makes it jump with joy. */
function RoomPet({ pet, area }: { pet: { emoji: string; title: string }; area: RoomArea }) {
  const [state, setState] = useState<{ x: number; y: number; face: 1 | -1; action: PetAction }>({ x: 45, y: 0, face: 1, action: 'walk' });
  const [petted, setPetted] = useState(0);
  useEffect(() => {
    let alive = true;
    let t: ReturnType<typeof setTimeout>;
    const step = () => {
      if (!alive) return;
      setState(prev => {
        const roll = Math.random();
        if (prev.action === 'walk' || roll < 0.45) {
          if (prev.action === 'walk') {
            const next = PET_ACTIONS[1 + Math.floor(Math.random() * (PET_ACTIONS.length - 1))]!.key;
            return { ...prev, action: next };
          }
        }
        const x = 8 + Math.random() * 84;
        return { x, y: Math.random() * 10, face: x > prev.x ? 1 : -1, action: 'walk' };
      });
      t = setTimeout(step, 2500 + Math.random() * 3500);
    };
    t = setTimeout(step, 1200);
    return () => { alive = false; clearTimeout(t); };
  }, []);
  const action = PET_ACTIONS.find(a => a.key === state.action)!;
  const jumping = petted > 0 && Date.now() - petted < 1200;
  return <button type="button" className={`room-pet area-${area} pet-${state.action} ${jumping ? 'pet-jump' : ''}`}
    style={{ left: `${state.x}%`, marginBottom: `${state.y}%` }}
    aria-label={`${pet.title}: ${action.label}. Toque para fazer carinho`}
    onClick={() => { setPetted(Date.now()); setState(s => ({ ...s, action: 'happy' })); }}>
    <span className="room-pet-body" style={{ transform: `scaleX(${state.face})` }}>{pet.emoji}</span>
    {(jumping || action.fx) && <span className="room-pet-fx" aria-hidden="true">{jumping ? '💖' : action.fx}</span>}
  </button>;
}
