import type { Participant } from './types';

/** SM facilita; se não houver nenhum SM online, qualquer participante pode facilitar. */
export function canFacilitate(
  me: Participant | undefined,
  online: Participant[],
): boolean {
  if (!me) return false;
  if (me.role === 'sm') return true;
  return !online.some((p) => p.role === 'sm');
}

/** Dev e QA votam; SM só vota se a opção da sala estiver ligada. */
export function canVote(p: Participant | undefined, smVotes: boolean): boolean {
  if (!p) return false;
  return p.role !== 'sm' || smVotes;
}
