import type { StoryWithId } from './types';
import { numericValue } from './scale';

export function totalPoints(stories: StoryWithId[]): number {
  return stories.reduce((sum, s) => {
    const v = s.status === 'estimated' && s.estimate ? numericValue(s.estimate) : null;
    return sum + (v ?? 0);
  }, 0);
}

function csvCell(v: string | undefined): string {
  const s = v ?? '';
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(stories: StoryWithId[]): string {
  const rows = [['Chave', 'Título', 'Estimativa', 'Link']];
  for (const s of stories) rows.push([s.key ?? '', s.title, s.estimate ?? '', s.link ?? '']);
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

export function toMarkdown(stories: StoryWithId[], roomId: string): string {
  const lines = [`**Planning Poker — sala ${roomId}**`, ''];
  for (const s of stories) {
    const label = s.key ? `${s.key} ${s.title}` : s.title;
    const title = s.link ? `[${label}](${s.link})` : label;
    lines.push(`- ${title}: **${s.estimate ?? 'não estimada'}**`);
  }
  lines.push('', `Total: **${totalPoints(stories).toLocaleString('pt-BR')} pontos**`);
  return lines.join('\n');
}
