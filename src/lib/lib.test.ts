import { describe, expect, it } from 'vitest';
import { computeStats, nearestCard, median } from './scale';
import { parseBulkStories } from './parse';
import { generateRoomId, normalizeRoomId } from './roomId';
import { canFacilitate, canVote } from './permissions';
import { toCsv, toMarkdown, totalPoints } from './export';
import type { Participant, StoryWithId } from './types';

describe('estatísticas', () => {
  it('calcula média, mediana e sugestão ignorando ? e ☕', () => {
    const s = computeStats({ a: '3', b: '5', c: '5', d: '?', e: '☕' });
    expect(s.total).toBe(5);
    expect(s.mean).toBeCloseTo(13 / 3);
    expect(s.median).toBe(5);
    expect(s.suggestion).toBe('5');
    expect(s.consensus).toBe(false);
    expect(s.distribution).toEqual([
      { card: '3', count: 1 },
      { card: '5', count: 2 },
      { card: '?', count: 1 },
      { card: '☕', count: 1 },
    ]);
  });

  it('detecta consenso', () => {
    expect(computeStats({ a: '8', b: '8' }).consensus).toBe(true);
    expect(computeStats({}).consensus).toBe(false);
  });

  it('detecta divergência acima de 2 posições na escala', () => {
    // 2 -> 8: posições 3 e 6 (distância 3)
    const s = computeStats({ a: '2', b: '8' });
    expect(s.divergent).toBe(true);
    expect(s.minCard).toBe('2');
    expect(s.maxCard).toBe('8');
    // 3 -> 8: distância 2, não diverge
    expect(computeStats({ a: '3', b: '8' }).divergent).toBe(false);
  });

  it('trata ½ como 0,5', () => {
    expect(computeStats({ a: '½', b: '½' }).median).toBe(0.5);
  });

  it('sugere a carta mais próxima da mediana, em empate a maior', () => {
    expect(nearestCard(4)).toBe('5');
    expect(nearestCard(10)).toBe('8');
    expect(nearestCard(10.5)).toBe('13');
    expect(nearestCard(0.25)).toBe('½');
    expect(median([1, 2, 3, 5])).toBe(2.5);
    expect(computeStats({ a: '2', b: '3' }).suggestion).toBe('3');
  });

  it('sem votos numéricos não há sugestão', () => {
    const s = computeStats({ a: '?', b: '☕' });
    expect(s.suggestion).toBeNull();
    expect(s.divergent).toBe(false);
  });
});

describe('colar em lote', () => {
  it('extrai chaves e títulos, ignora linhas vazias e marcadores', () => {
    expect(
      parseBulkStories(
        'PROJ-123 Login com SSO\n\n- proj-7: Ajustar relatório\n* Sem chave aqui\n2. ABC-9 — Tela X\nXYZ-1',
      ),
    ).toEqual([
      { key: 'PROJ-123', title: 'Login com SSO' },
      { key: 'PROJ-7', title: 'Ajustar relatório' },
      { title: 'Sem chave aqui' },
      { key: 'ABC-9', title: 'Tela X' },
      { key: 'XYZ-1', title: 'XYZ-1' },
    ]);
  });

  it('não confunde hífen comum com chave', () => {
    expect(parseBulkStories('Pré-cadastro de cliente')).toEqual([{ title: 'Pré-cadastro de cliente' }]);
  });
});

describe('ID da sala', () => {
  it('gera no formato XXX-XXX e normaliza entrada', () => {
    const id = generateRoomId();
    expect(id).toMatch(/^[A-Z2-9]{3}-[A-Z2-9]{3}$/);
    expect(normalizeRoomId(id.toLowerCase().replace('-', ' '))).toBe(id);
    expect(normalizeRoomId('ABC')).toBeNull();
    expect(normalizeRoomId('ABC-10O')).toBeNull();
  });
});

describe('permissões', () => {
  const dev: Participant = { name: 'Ana', role: 'dev', joinedAt: 0 };
  const sm: Participant = { name: 'Bia', role: 'sm', joinedAt: 0 };

  it('SM facilita; sem SM online qualquer um facilita', () => {
    expect(canFacilitate(sm, [sm, dev])).toBe(true);
    expect(canFacilitate(dev, [sm, dev])).toBe(false);
    expect(canFacilitate(dev, [dev])).toBe(true);
    expect(canFacilitate(undefined, [])).toBe(false);
  });

  it('SM só vota com a opção ligada', () => {
    expect(canVote(dev, false)).toBe(true);
    expect(canVote(sm, false)).toBe(false);
    expect(canVote(sm, true)).toBe(true);
  });
});

describe('exportação', () => {
  const stories: StoryWithId[] = [
    { id: '1', key: 'P-1', title: 'Tela, "nova"', order: 0, status: 'estimated', estimate: '5', link: 'https://x/P-1' },
    { id: '2', title: 'Ajuste', order: 1, status: 'estimated', estimate: '½' },
    { id: '3', title: 'Pendente', order: 2, status: 'pending' },
    { id: '4', title: 'Dúvida', order: 3, status: 'estimated', estimate: '?' },
  ];

  it('soma apenas estimativas numéricas', () => {
    expect(totalPoints(stories)).toBe(5.5);
  });

  it('gera CSV com escape', () => {
    const csv = toCsv(stories).split('\r\n');
    expect(csv[0]).toBe('Chave,Título,Estimativa,Link');
    expect(csv[1]).toBe('P-1,"Tela, ""nova""",5,https://x/P-1');
    expect(csv[3]).toBe(',Pendente,,');
  });

  it('gera Markdown', () => {
    const md = toMarkdown(stories, 'ABC-DEF');
    expect(md).toContain('- [P-1 Tela, "nova"](https://x/P-1): **5**');
    expect(md).toContain('- Pendente: **não estimada**');
    expect(md).toContain('Total: **5,5 pontos**');
  });
});
