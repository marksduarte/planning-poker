import { useEffect, useMemo, useState } from 'react';
import { watchRoom } from './firebase';
import { canFacilitate, canVote } from './permissions';
import type { Participant, RoomData, StoryWithId } from './types';

export interface Seat extends Participant {
  uid: string;
  voter: boolean;
  vote?: string;
}

export function useRoomData(roomId: string) {
  const [room, setRoom] = useState<RoomData | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  useEffect(
    () => watchRoom(roomId, setRoom, (e) => setError(e.message)),
    [roomId],
  );
  return { room, error };
}

/** Deriva tudo o que a tela precisa a partir do snapshot da sala. */
export function useDerived(room: RoomData | null | undefined, uid: string) {
  return useMemo(() => {
    const participants = room?.participants ?? {};
    const presence = room?.presence ?? {};
    const smVotes = room?.meta?.smVotes ?? false;
    const votes = room?.votes ?? {};

    const seats: Seat[] = Object.entries(participants)
      .filter(([id]) => presence[id] && Object.keys(presence[id]).length > 0)
      .map(([id, p]) => ({ ...p, uid: id, voter: canVote(p, smVotes), vote: votes[id] }))
      .sort((a, b) => a.joinedAt - b.joinedAt);

    const me = participants[uid];
    const stories: StoryWithId[] = Object.entries(room?.stories ?? {})
      .map(([id, s]) => ({ ...s, id }))
      .sort((a, b) => a.order - b.order);
    const current = room?.current ?? { revealed: false };
    const currentStory = stories.find((s) => s.id === current.storyId);

    const voters = seats.filter((s) => s.voter);
    // Só contam votos de quem está online e pode votar.
    const countedVotes: Record<string, string> = {};
    for (const s of voters) if (s.vote) countedVotes[s.uid] = s.vote;

    return {
      me,
      seats,
      voters,
      stories,
      current,
      currentStory,
      countedVotes,
      votedCount: Object.keys(countedVotes).length,
      smVotes,
      iFacilitate: canFacilitate(me, seats),
      iVote: canVote(me, smVotes),
      myVote: votes[uid],
    };
  }, [room, uid]);
}
