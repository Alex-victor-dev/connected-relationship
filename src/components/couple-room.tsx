import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { BedDouble, Bot, BriefcaseBusiness, LoaderCircle, Refrigerator, Sofa } from 'lucide-react';
import { MiniAvatar } from '@/components/mini-avatar';
import { Robot } from '@/components/robot';
import { Button } from '@/components/ui/button';
import type { AvatarLook } from '@/lib/avatars';
import { ROBOTS, resolveStyle } from '@/lib/robots';
import { formatRoomActivity, getRoomSpot, ROOM_SPOTS, resolveRoomSpot, type RoomSpot } from '@/lib/room';

const SPOT_ICONS: Record<RoomSpot, LucideIcon> = {
  bed: BedDouble,
  desk: BriefcaseBusiness,
  sofa: Sofa,
  kitchen: Refrigerator,
  shelf: Bot,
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
export function CoupleRoom({ uid, myLook, partnerLook, myName, partnerName, partnerCustomized, positions, styles, busy, onMove, bubbles = {}, burst, togetherLabel, spooning = false, children }: {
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
  const [kissing, setKissing] = useState(false);
  useEffect(() => {
    if (!burst || burst.emoji !== '😘' || !sameSpot) return;
    setKissing(true);
    const t = setTimeout(() => setKissing(false), 2800);
    return () => clearTimeout(t);
  }, [burst?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="room-layout">
    <div>
      <div className="room-scene">
        <svg className="room-scene-art" viewBox="0 0 960 620" role="group" aria-label="Quartinho virtual interativo do casal">
          <rect width="960" height="620" className="room-wall" />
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
            <rect x="766" y="68" width="136" height="224" rx="13" className="room-fridge" />
            <path d="M766 145 H902" className="room-fridge-line" />
            <rect x="781" y="91" width="6" height="37" rx="3" className="room-metal" />
            <rect x="781" y="163" width="6" height="54" rx="3" className="room-metal" />
            <rect x="821" y="91" width="43" height="37" rx="3" className="room-note" transform="rotate(-5 842 109)" />
            <path d="M830 103 H853 M830 111 H849" className="room-note-line" />
            <circle cx="843" cy="94" r="4" className="room-magnet" />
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
        </svg>

        {people.map((person, index) => {
          const spot = getRoomSpot(person.position?.spot);
          const lying = !!person.position && spot.key === 'bed';
          // Lying: head on the pillow, side by side; spooning or kissing in bed brings them close together.
          const close = sameSpot && (spooning || kissing);
          const left = lying ? (close ? (index === 0 ? 20.5 : 22) : 21) : spot.x + (sameSpot ? (kissing ? (index === 0 ? -3.4 : 3.4) : (index === 0 ? -8 : 8)) : 0);
          const top = lying ? (close ? (index === 0 ? 59.5 : 64.5) : sameSpot ? (index === 0 ? 58 : 67) : 62) : spot.y;
          const pose = lying ? (spooning ? 'lying spoon' : 'lying') : kissing ? `kissing kiss-${index === 0 ? 'left' : 'right'}` : '';
          return <figure
            key={person.id}
            className={`room-person ${pose} ${person.customized ? '' : 'not-customized'}`}
            style={{ left: `${left}%`, top: `${top}%`, zIndex: lying && spooning ? 3 - index : undefined }}
          >
            {(index === 0 ? bubbles.me : bubbles.partner) && <div className="room-bubble" role="status">{index === 0 ? bubbles.me : bubbles.partner}</div>}
            {burst && !kissing && burst.target === (index === 0 ? 'me' : 'partner') && <div key={burst.key} className="room-burst" aria-hidden="true"><span>{burst.emoji}</span><span>💗</span><span>{burst.emoji}</span></div>}
            <MiniAvatar look={person.look} title={`Avatar de ${person.name}`} mood={kissing && sameSpot ? 'kiss' : spooning && lying ? 'sleep' : 'default'} />
            <figcaption>{person.name}</figcaption>
          </figure>;
        })}
        {people.some(p => p.position && getRoomSpot(p.position.spot).key === 'bed') && <div className="room-blanket-over" aria-hidden="true" />}
        {spooning && !kissing && <div className="room-zzz" aria-hidden="true"><span>z</span><span>z</span><span>Z</span></div>}
        {kissing && <div className="room-kiss-hearts" style={{ left: `${getRoomSpot(mySpot).x}%`, top: `${getRoomSpot(mySpot).y - 20}%` }} aria-hidden="true"><span>💋</span><span>💗</span><span>💞</span></div>}
        {sameSpot && myPosition && partnerPosition && togetherLabel && <div className="room-together" style={{ left: `${getRoomSpot(mySpot).x}%`, top: `${getRoomSpot(mySpot).y + 5}%` }}>💞 {togetherLabel}</div>}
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
          {ROOM_SPOTS.map(spot => {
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
