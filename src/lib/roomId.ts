// Sem caracteres ambíguos (0/O, 1/I/L) para facilitar ditar o código.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateRoomId(random: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return `${s.slice(0, 3)}-${s.slice(3)}`;
}

/** Normaliza o que o usuário digitou ("k7p q2x", "K7PQ2X") para "K7P-Q2X". Retorna null se inválido. */
export function normalizeRoomId(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (raw.length !== 6) return null;
  if ([...raw].some((c) => !ALPHABET.includes(c))) return null;
  return `${raw.slice(0, 3)}-${raw.slice(3)}`;
}
