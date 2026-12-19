/**
 * Vídeos do canal "Calculos Online" incorporados no site (F93).
 *
 * Regra do canal (Paulo, 01/12/2026): todo vídeo tem um post associado — um que já responde à mesma pergunta ou
 * um novo. O MDX do post usa `<VideoYouTube id="…" />` e o resto (título, descrição, data, duração) mora aqui,
 * num lugar só, para o `VideoObject` do JSON-LD e o player saírem dos mesmos dados.
 *
 * Os títulos são os publicados no YouTube (conferidos pelo oEmbed); a duração é a do arquivo final enviado.
 * Vídeo novo: acrescentar aqui e em `dados/leituras/videos.json` (leitura do Raio-X).
 */
export interface VideoCanal {
  /** ID do YouTube (o que vem depois de `youtu.be/`). */
  id: string
  titulo: string
  /** Uma ou duas frases: vai para o `VideoObject` e para o texto alternativo da capa. */
  descricao: string
  /**
   * Data e hora da publicação no YouTube, com o fuso de Brasília (`2026-12-01T23:10:27-03:00`). Só a data gera os avisos
   * "datetime inválido" e "falta o fuso horário" de `uploadDate` no Search Console (19/12/2026). O valor está no
   * `uploadDate` da página pública do vídeo, no fuso do Pacífico: converter.
   */
  publicado: string
  /** Duração em segundos, arredondada. */
  duracaoSeg: number
}

export const VIDEOS: Record<string, VideoCanal> = {
  // V1: sem post; vai na própria página do Tesouro Reserva, na seção do IOF (decisão do Paulo, 17/12/2026).
  kSFT8qBrfqA: {
    id: 'kSFT8qBrfqA',
    titulo: 'Tesouro Reserva: quanto rende e quanto o IOF leva se você resgatar antes de 30 dias',
    descricao:
      'R$ 1.000 no Tesouro Reserva resgatados com 15 e com 30 dias: quanto o IOF leva do rendimento antes de 30 dias e a comparação com a poupança, feita no simulador.',
    publicado: '2026-11-25T22:09:10-03:00',
    duracaoSeg: 108,
  },
  '3GV6z9MdQig': {
    id: '3GV6z9MdQig',
    titulo: 'Por que a segunda parcela do 13º vem menor? A conta, com INSS e imposto de renda',
    descricao:
      'A primeira parcela do 13º vem sem desconto; o INSS e o imposto de renda do 13º inteiro saem de uma vez na segunda. A conta feita na calculadora do 13º.',
    publicado: '2026-11-27T13:20:20-03:00',
    duracaoSeg: 93,
  },
  '7Zc5sA6v814': {
    id: '7Zc5sA6v814',
    titulo: 'Férias e 13º em dezembro: quanto cai na conta (e por que o salário do mês vem menor)',
    descricao:
      'Recibo de férias, 1ª e 2ª parcela do 13º: quanto cai em cada pagamento, o total líquido e por que o salário do mês das férias vem menor.',
    publicado: '2026-12-01T00:38:25-03:00',
    duracaoSeg: 107,
  },
  Ec3WmirIR6o: {
    id: 'Ec3WmirIR6o',
    titulo: 'R$ 10 mil na poupança: quanto você deixa de ganhar em 1 ano',
    descricao:
      'R$ 10 mil por 12 meses na poupança, no Tesouro Selic e no CDB, já sem o imposto: quanto sobra em cada um e quando a poupança ganha do CDB.',
    publicado: '2026-12-03T18:42:16-03:00',
    duracaoSeg: 91,
  },
  UkTZi0jeLqY: {
    id: 'UkTZi0jeLqY',
    titulo: 'CDB ou Tesouro Selic: qual rende mais com R$ 10 mil e com R$ 50 mil',
    descricao:
      'CDB de 100% do CDI e Tesouro Selic com R$ 10 mil e com R$ 50 mil: onde a taxa de custódia vira a conta e por que o percentual do CDI pesa mais.',
    publicado: '2026-12-01T23:10:27-03:00',
    duracaoSeg: 99,
  },
  '8GQldLGF82M': {
    id: '8GQldLGF82M',
    titulo: 'Pedir demissão, acordo ou ser demitido: quanto muda no acerto',
    descricao:
      'O mesmo salário, o mesmo tempo de casa e quatro motivos de saída: quanto a empresa paga em cada um, o que acontece com o FGTS e quem tem seguro-desemprego.',
    publicado: '2026-12-19T13:24:24-03:00',
    duracaoSeg: 96,
  },
  aC4voGhk6CQ: {
    id: 'aC4voGhk6CQ',
    titulo: 'R$ 500 por mês: quanto vira em 5, 10 e 20 anos?',
    descricao:
      'Quanto R$ 500 por mês viram em 5, 10 e 20 anos com taxa de exemplo de 0,8% ao mês, quando os juros passam o que foi guardado e o peso do imposto e da inflação.',
    publicado: '2026-12-19T16:18:01-03:00',
    duracaoSeg: 81,
  },
}

export function findVideo(id: string): VideoCanal | undefined {
  return VIDEOS[id]
}

/** Segundos → duração ISO 8601 (`PT1M47S`), o formato do `VideoObject`. */
export function duracaoISO(seg: number): string {
  const m = Math.floor(seg / 60)
  const s = seg % 60
  return `PT${m > 0 ? `${m}M` : ''}${s}S`
}

/** Capa em alta definição: existe para todo vídeo enviado em 1080p e mostra a thumbnail personalizada. */
export function capaVideo(id: string): string {
  return `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`
}
