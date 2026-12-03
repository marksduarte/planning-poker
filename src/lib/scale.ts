/** Fibonacci modificada até 40. "?" = não sei, "☕" = preciso de pausa. */
export const SCALE = ['0', '½', '1', '2', '3', '5', '8', '13', '20', '40', '?', '☕'] as const;
export type Card = (typeof SCALE)[number];

export const NUMERIC_CARDS = SCALE.filter((c) => numericValue(c) !== null);

export function numericValue(card: string): number | null {
  if (card === '½') return 0.5;
  if (card === '?' || card === '☕') return null;
  const n = Number(card);
  return Number.isFinite(n) ? n : null;
}

export function isCard(value: string): value is Card {
  return (SCALE as readonly string[]).includes(value);
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Carta numérica mais próxima do valor; em empate, a maior (estimativa conservadora). */
export function nearestCard(value: number): Card {
  let best: Card = NUMERIC_CARDS[0];
  let bestDist = Infinity;
  for (const c of NUMERIC_CARDS) {
    const d = Math.abs((numericValue(c) as number) - value);
    if (d <= bestDist) {
      best = c;
      bestDist = d;
    }
  }
  return best;
}

/** Quantas posições há entre duas cartas na escala. */
export function scaleDistance(a: Card, b: Card): number {
  return Math.abs(SCALE.indexOf(a) - SCALE.indexOf(b));
}

/** Divergência alta: maior e menor voto numérico distantes mais de 2 posições na escala. */
export const DIVERGENCE_THRESHOLD = 2;

export interface VoteStats {
  total: number;
  distribution: { card: Card; count: number }[];
  mean: number | null;
  median: number | null;
  consensus: boolean;
  divergent: boolean;
  minCard: Card | null;
  maxCard: Card | null;
  suggestion: Card | null;
}

export function computeStats(votes: Record<string, string>): VoteStats {
  const cards = Object.values(votes).filter(isCard);
  const counts = new Map<Card, number>();
  for (const c of cards) counts.set(c, (counts.get(c) ?? 0) + 1);
  const distribution = SCALE.filter((c) => counts.has(c)).map((card) => ({
    card,
    count: counts.get(card)!,
  }));

  const numericCards = cards.filter((c) => numericValue(c) !== null);
  const nums = numericCards.map((c) => numericValue(c) as number);
  const med = median(nums);

  let minCard: Card | null = null;
  let maxCard: Card | null = null;
  for (const c of numericCards) {
    if (minCard === null || SCALE.indexOf(c) < SCALE.indexOf(minCard)) minCard = c;
    if (maxCard === null || SCALE.indexOf(c) > SCALE.indexOf(maxCard)) maxCard = c;
  }

  return {
    total: cards.length,
    distribution,
    mean: mean(nums),
    median: med,
    consensus: cards.length > 0 && distribution.length === 1,
    divergent:
      minCard !== null && maxCard !== null && scaleDistance(minCard, maxCard) > DIVERGENCE_THRESHOLD,
    minCard,
    maxCard,
    suggestion: med === null ? null : nearestCard(med),
  };
}

export function formatNumber(n: number | null): string {
  if (n === null) return '—';
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}
