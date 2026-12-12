export const CARD_DECKS = {
  Romance: ['Qual foi o momento em que você soube que me amava?', 'Que gesto meu faz você se sentir mais amado(a)?', 'Como seria nosso encontro dos sonhos?', 'Qual música lembra a gente?'],
  Risadas: ['Qual foi a situação mais engraçada que vivemos juntos?', 'Que mania minha você acha mais divertida?', 'Se fôssemos personagens de um filme, qual seria?', 'Qual foi o nosso maior mico?'],
  Memórias: ['Do que você mais lembra do nosso primeiro encontro?', 'Qual viagem nossa você repetiria amanhã?', 'Que foto nossa você mais gosta e por quê?', 'Qual conquista nossa te deixa mais orgulhoso(a)?'],
  'Mais intimidade': ['O que te faz se sentir mais próximo(a) de mim?', 'Que carinho você gostaria de receber mais?', 'Qual lugar seria perfeito para uma noite só nossa?', 'O que você nunca me contou e gostaria de contar?'],
} as const;
export type Deck = keyof typeof CARD_DECKS;
export const CHALLENGES = ['Façam uma massagem de 5 minutos um no outro 💆', 'Cozinhem algo juntos hoje 🍳', 'Assistam um filme sem celular 🎬', 'Escrevam um bilhete carinhoso na geladeira 💌', 'Dancem uma música juntos na sala 💃', 'Façam uma caminhada de mãos dadas 🚶', 'Relembrem 3 momentos favoritos do ano ✨', 'Mandem uma mensagem de amor no meio do dia 📱'];
/** Picks a random item different from the current one when possible. */
export function pickOther<T>(list: readonly T[], current?: T, rnd = Math.random): T {
  const pool = list.length > 1 ? list.filter(x => x !== current) : list;
  return pool[Math.floor(rnd() * pool.length)]!;
}

type Theme = { keys: string[]; deck: Deck; challenges: string[] };
// Themes match normalized area names, so renamed areas fall back to the general challenges.
const THEMES: Theme[] = [
  { keys: ['sexualidade', 'intimidade', 'romance'], deck: 'Mais intimidade', challenges: ['Preparem uma noite só de vocês, sem celular 🕯️', 'Digam um ao outro um desejo que gostariam de viver juntos 💭', 'Dancem uma música lenta abraçados 💃'] },
  { keys: ['carinho', 'afeto'], deck: 'Romance', challenges: ['Façam 5 minutos de cafuné sem celular por perto 💆', 'Deem um abraço de 1 minuto em silêncio 🤗', 'Durmam de conchinha hoje 💞'] },
  { keys: ['lazer', 'diversao', 'felicidade', 'satisfacao'], deck: 'Risadas', challenges: ['Joguem um jogo de tabuleiro ou cartas juntos 🎲', 'Cozinhem algo novo juntos hoje 🍳', 'Contem a história mais engraçada do início do namoro 😂'] },
  { keys: ['comunicacao', 'conflitos', 'conexao', 'apoio'], deck: 'Mais intimidade', challenges: ['Conversem 10 minutos sem interromper: um fala, o outro só escuta 👂', 'Cada um conta o melhor e o pior momento da semana 🗣️', 'Perguntem: "o que eu posso fazer para você se sentir mais acolhido(a)?" 💬'] },
  { keys: ['atencao', 'prioridade', 'companheirismo', 'reciprocidade'], deck: 'Memórias', challenges: ['Jantem juntos sem celular na mesa 🍽️', 'Mandem uma mensagem de carinho no meio do dia 📱', 'Façam uma caminhada de mãos dadas 🚶'] },
  { keys: ['confianca', 'lealdade', 'respeito', 'admiracao'], deck: 'Memórias', challenges: ['Digam 3 coisas que admiram um no outro ✨', 'Escrevam um bilhete de gratidão na geladeira 💌', 'Relembrem um momento em que um apoiou o outro 🤝'] },
  { keys: ['futuro', 'proposito', 'financeira', 'compatibilidade', 'liberdade'], deck: 'Memórias', challenges: ['Sonhem juntos: onde querem estar daqui a 5 anos? 🌅', 'Planejem um passeio ou viagem que cabe no bolso 🗺️', 'Cada um conta um sonho pessoal e como o outro pode apoiar 🌱'] },
];
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export type FocusInput = { name: string; score: number | null; regressed: boolean };
/** Picks the area that most needs care: lowest score, regressions first on ties; only themed areas count. */
export function focusArea(areas: FocusInput[]) {
  const rated = areas.filter(a => a.score !== null && a.score < 4).map(a => ({ ...a, theme: THEMES.find(t => t.keys.some(k => norm(a.name).includes(k))) })).filter(a => a.theme);
  rated.sort((a, b) => a.score! - b.score! || Number(b.regressed) - Number(a.regressed));
  const top = rated[0];
  return top ? { name: top.name, score: top.score!, deck: top.theme!.deck, challenges: top.theme!.challenges } : null;
}
