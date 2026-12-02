export interface ParsedStory {
  key?: string;
  title: string;
}

const KEY_RE = /^([A-Za-z][A-Za-z0-9]*-\d+)\b\s*[-–—:|]?\s*(.*)$/;

/**
 * Converte um texto colado em histórias: uma por linha.
 * Se a linha começar com uma chave tipo PROJ-123, ela vira o identificador.
 * Marcadores de lista (-, *, •, 1.) no início são ignorados.
 */
export function parseBulkStories(text: string): ParsedStory[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, '').trim())
    .filter(Boolean)
    .map((line) => {
      const m = KEY_RE.exec(line);
      if (m) {
        const key = m[1].toUpperCase();
        const title = m[2].trim();
        return { key, title: title || key };
      }
      return { title: line };
    });
}
