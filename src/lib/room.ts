export type RoomSpot = 'bed' | 'desk' | 'sofa' | 'kitchen' | 'shelf' | 'hammock' | 'telescope' | 'moon_table' | 'garden' | 'grill' | 'swing' | 'pool' | 'pet_house' | 'big_pool' | 'sunbed' | 'pool_bar' | 'mansion_door';
export type RoomArea = 'quarto' | 'varanda' | 'quintal' | 'mansao';

export const ROOM_AREAS: ReadonlyArray<{ key: RoomArea; label: string }> = [
  { key: 'quarto', label: '🛏️ Quarto' },
  { key: 'varanda', label: '🌙 Varanda das Estrelas' },
  { key: 'quintal', label: '🌳 Quintal' },
  { key: 'mansao', label: '🏡 Mansão & Piscina' },
];

/** Areas that must be bought in the couple shop before anyone can stand there. */
export const LOCKED_AREAS: Partial<Record<RoomArea, string>> = { quintal: 'quintal', mansao: 'casa_grande' };

export const ROOM_SPOTS: ReadonlyArray<{ key: RoomSpot; area: RoomArea; label: string; status: string; x: number; y: number }> = [
  { key: 'bed', area: 'quarto', label: 'Cama', status: 'Descansando', x: 22, y: 76 },
  { key: 'desk', area: 'quarto', label: 'Mesa', status: 'Trabalhando', x: 73, y: 76 },
  { key: 'sofa', area: 'quarto', label: 'Sofá', status: 'Relaxando no sofá', x: 48, y: 77 },
  { key: 'kitchen', area: 'quarto', label: 'Cozinha', status: 'Na cozinha', x: 87, y: 63 },
  { key: 'shelf', area: 'quarto', label: 'Prateleira dos robôs', status: 'Perto dos robôs', x: 49, y: 48 },
  { key: 'hammock', area: 'varanda', label: 'Rede', status: 'Balançando na rede', x: 30, y: 62 },
  { key: 'telescope', area: 'varanda', label: 'Telescópio', status: 'Olhando as estrelas', x: 76, y: 66 },
  { key: 'moon_table', area: 'varanda', label: 'Mesinha ao luar', status: 'Brindando ao luar', x: 54, y: 80 },
  { key: 'garden', area: 'varanda', label: 'Jardinzinho', status: 'Cuidando das plantas', x: 12, y: 82 },
  { key: 'grill', area: 'quintal', label: 'Churrasqueira', status: 'Fazendo um churrasquinho', x: 16, y: 70 },
  { key: 'swing', area: 'quintal', label: 'Balanço', status: 'No balanço', x: 42, y: 66 },
  { key: 'pool', area: 'quintal', label: 'Piscininha', status: 'Na piscininha', x: 66, y: 82 },
  { key: 'pet_house', area: 'quintal', label: 'Casinha do pet', status: 'Brincando com o pet', x: 87, y: 72 },
  { key: 'mansion_door', area: 'mansao', label: 'Entrada da mansão', status: 'Curtindo a casa nova', x: 50, y: 52 },
  { key: 'big_pool', area: 'mansao', label: 'Piscina grande', status: 'Boiando na piscina', x: 56, y: 82 },
  { key: 'sunbed', area: 'mansao', label: 'Espreguiçadeiras', status: 'Tomando sol', x: 14, y: 80 },
  { key: 'pool_bar', area: 'mansao', label: 'Bar da piscina', status: 'Tomando um drink', x: 88, y: 74 },
];

export function spotArea(value?: string | null): RoomArea {
  return getRoomSpot(value).area;
}

/** Stored or missing positions always resolve to a known place in the room. */
export function resolveRoomSpot(value?: string | null): RoomSpot {
  return ROOM_SPOTS.some(s => s.key === value) ? value as RoomSpot : 'sofa';
}

export function getRoomSpot(value?: string | null) {
  const key = resolveRoomSpot(value);
  return ROOM_SPOTS.find(s => s.key === key)!;
}

/** Elapsed time describes the saved position; it does not claim the partner is online. */
export function formatRoomActivity(value?: string | null, now = Date.now()): string {
  if (!value) return 'Sem posição salva';
  const elapsed = Math.max(0, now - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return 'Agora';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'há 1 dia' : `há ${days} dias`;
}

export const INVITE_TEXT: Record<RoomSpot, { ask: string; together: string }> = {
  bed: { ask: 'Chamar para deitar junto', together: 'Deitadinhos juntos' },
  sofa: { ask: 'Chamar para sentar no sofá junto', together: 'Juntinhos no sofá' },
  kitchen: { ask: 'Chamar para beliscar algo junto', together: 'Cozinhando juntos' },
  desk: { ask: 'Chamar para trabalhar junto', together: 'Trabalhando lado a lado' },
  shelf: { ask: 'Chamar para brincar com os robôs', together: 'Brincando com os robôs' },
  hammock: { ask: 'Chamar para deitar na rede', together: 'Balançando juntinhos na rede' },
  telescope: { ask: 'Chamar para ver as estrelas', together: 'Vendo as estrelas juntos' },
  moon_table: { ask: 'Chamar para um brinde ao luar', together: 'Brinde a dois ao luar' },
  garden: { ask: 'Chamar para cuidar das plantas', together: 'Cuidando do jardim juntos' },
  grill: { ask: 'Chamar para um churrasquinho', together: 'Churrasquinho a dois' },
  swing: { ask: 'Chamar para o balanço', together: 'Balançando juntinhos' },
  pool: { ask: 'Chamar para a piscininha', together: 'Refrescando juntos' },
  pet_house: { ask: 'Chamar para brincar com o pet', together: 'Brincando com o pet juntos' },
  big_pool: { ask: 'Chamar para um mergulho', together: 'Boiando juntinhos' },
  sunbed: { ask: 'Chamar para tomar sol', together: 'Tomando sol a dois' },
  pool_bar: { ask: 'Chamar para um drink', together: 'Brindando na piscina' },
  mansion_door: { ask: 'Chamar para conhecer a casa', together: 'Curtindo a casa nova' },
};

export const TOUCHES = [
  { key: 'kiss', emoji: '😘', label: 'Beijinho' },
  { key: 'hug', emoji: '🤗', label: 'Abraço' },
  { key: 'cuddle', emoji: '💆', label: 'Cafuné' },
] as const;

export const QUICK_PHRASES = ['Tô com saudade 💕', 'Vem cá, amor', 'Pensando em você', 'Que dia cansativo…'];

export type RoomEvent = { id: string; sender_id: string; kind: string; spot: string | null; body: string; response: string | null; created_at: string };

/** A speech bubble lasts 1 minute, so the room feels like a live conversation. */
export const BUBBLE_TTL_MS = 60_000;
/** Invites expire after 2 hours without an answer. */
export const INVITE_TTL_MS = 2 * 60 * 60_000;

export function latestBubble(events: RoomEvent[], sender: string, now = Date.now()) {
  const say = events.filter(e => e.kind === 'say' && e.sender_id === sender).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return say && now - Date.parse(say.created_at) < BUBBLE_TTL_MS ? say : undefined;
}

/** The newest unanswered, unexpired invite another member sent to me. */
export function pendingInvite(events: RoomEvent[], me: string, now = Date.now()) {
  return events
    .filter(e => e.kind === 'invite' && e.sender_id !== me && !e.response && now - Date.parse(e.created_at) < INVITE_TTL_MS)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
}

/** Touches that make both avatars act together when they share a spot. */
export const GESTURES: Record<string, 'kiss' | 'hug' | 'cuddle'> = { '😘': 'kiss', '🤗': 'hug', '💆': 'cuddle' };

export const SPOON = { key: 'spoon', emoji: '💤', label: 'Conchinha' } as const;

/** Movie night: a touch whose body is `movie` or `movie:<title>`; both press play at the shared countdown. */
export const MOVIE = { key: 'movie', emoji: '🍿', label: 'Sessão Cinema' } as const;
/** Seconds between the invite and the shared "play" moment. */
export const MOVIE_COUNTDOWN_MS = 10_000;

export function movieBody(title: string) {
  const t = title.trim().slice(0, 120);
  return t ? `${MOVIE.key}:${t}` : MOVIE.key;
}

/** The movie session holds while both sit on the sofa and nobody moved after the latest movie touch. */
export function movieSession(events: RoomEvent[], positions: { spot: string; updated_at: string }[]) {
  if (positions.length < 2 || positions.some(p => p.spot !== 'sofa')) return undefined;
  const movie = events.filter(e => e.kind === 'touch' && (e.body === MOVIE.key || e.body.startsWith(`${MOVIE.key}:`))).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (!movie || !positions.every(p => Date.parse(p.updated_at) <= Date.parse(movie.created_at))) return undefined;
  return { id: movie.id, sender: movie.sender_id, title: movie.body.slice(MOVIE.key.length + 1), playAt: Date.parse(movie.created_at) + MOVIE_COUNTDOWN_MS };
}

export function touchInfo(key: string) {
  if (key === SPOON.key) return SPOON;
  if (key === MOVIE.key || key.startsWith(`${MOVIE.key}:`)) return MOVIE;
  return TOUCHES.find(t => t.key === key) ?? TOUCHES[0];
}

/** Spooning holds while both are on the bed and nobody moved after the latest spoon touch. */
export function isSpooning(events: RoomEvent[], positions: { spot: string; updated_at: string }[]) {
  if (positions.length < 2 || positions.some(p => p.spot !== 'bed')) return false;
  const spoon = events.filter(e => e.kind === 'touch' && e.body === SPOON.key).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return !!spoon && positions.every(p => Date.parse(p.updated_at) <= Date.parse(spoon.created_at));
}
