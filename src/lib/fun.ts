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
