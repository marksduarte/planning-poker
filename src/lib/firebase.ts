import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, onAuthStateChanged, signInAnonymously, type Auth } from 'firebase/auth';
import {
  connectDatabaseEmulator,
  getDatabase,
  get,
  onDisconnect,
  onValue,
  push,
  ref,
  remove,
  runTransaction,
  set,
  update,
  type Database,
  type DatabaseReference,
} from 'firebase/database';
import { firebaseConfig, useEmulator } from '../firebase-config';
import type { ParsedStory } from './parse';
import type { Participant, RoomData, StoryWithId } from './types';
import { generateRoomId } from './roomId';

let app: FirebaseApp | undefined;
let auth: Auth;
let db: Database;

function init() {
  if (!app) {
    if (useEmulator) {
      const host = window.location.hostname;
      app = initializeApp({ apiKey: 'demo', projectId: 'demo-poker-plain', databaseURL: `http://${host}:9000?ns=demo-poker-plain` });
      auth = getAuth(app);
      db = getDatabase(app);
      connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
      connectDatabaseEmulator(db, host, 9000);
    } else {
      app = initializeApp(firebaseConfig);
      auth = getAuth(app);
      db = getDatabase(app);
    }
  }
}

/** Faz login anônimo (persistido pelo Firebase no navegador) e devolve o uid. */
export function watchAuth(cb: (uid: string | null, error?: Error) => void): () => void {
  init();
  const unsub = onAuthStateChanged(auth, (user) => {
    if (user) cb(user.uid);
    else signInAnonymously(auth).catch((e: Error) => cb(null, e));
  });
  return unsub;
}

const roomPath = (roomId: string, sub = '') => `rooms/${roomId}${sub ? `/${sub}` : ''}`;
const r = (roomId: string, sub = '') => ref(db, roomPath(roomId, sub));

export function watchRoom(roomId: string, cb: (room: RoomData | null) => void, onError: (e: Error) => void) {
  init();
  return onValue(r(roomId), (snap) => cb(snap.val() as RoomData | null), onError);
}

/** Cria uma sala com ID novo (tenta de novo se colidir). */
export async function createRoom(): Promise<string> {
  init();
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = generateRoomId();
    const res = await runTransaction(r(id, 'meta'), (current) =>
      current === null ? { createdAt: Date.now(), smVotes: false } : undefined,
    );
    if (res.committed) return id;
  }
  throw new Error('Não foi possível gerar um código de sala livre. Tente de novo.');
}

export async function roomExists(roomId: string): Promise<boolean> {
  init();
  return (await get(r(roomId, 'meta'))).exists();
}

export function saveParticipant(roomId: string, uid: string, p: Participant) {
  return set(r(roomId, `participants/${uid}`), p);
}

/**
 * Mantém a presença do participante enquanto a aba estiver aberta.
 * Uma entrada por conexão, para que fechar uma de duas abas não derrube a outra.
 */
export function keepPresence(roomId: string, uid: string): () => void {
  let conn: DatabaseReference | null = null;
  const unsub = onValue(ref(db, '.info/connected'), (snap) => {
    if (snap.val() !== true) return;
    conn = push(r(roomId, `presence/${uid}`));
    onDisconnect(conn)
      .remove()
      .then(() => conn && set(conn, true))
      .catch(() => {});
  });
  return () => {
    unsub();
    if (conn) {
      onDisconnect(conn).cancel().catch(() => {});
      remove(conn).catch(() => {});
    }
  };
}

export function removeParticipant(roomId: string, uid: string) {
  return update(ref(db), {
    [roomPath(roomId, `participants/${uid}`)]: null,
    [roomPath(roomId, `presence/${uid}`)]: null,
    [roomPath(roomId, `votes/${uid}`)]: null,
  });
}

export function setSmVotes(roomId: string, value: boolean) {
  return set(r(roomId, 'meta/smVotes'), value);
}

// ---------- Histórias ----------

export function addStories(roomId: string, items: (ParsedStory & { link?: string; description?: string })[], startOrder: number) {
  const updates: Record<string, unknown> = {};
  items.forEach((item, i) => {
    const id = push(r(roomId, 'stories')).key!;
    const story: Record<string, unknown> = { title: item.title, order: startOrder + i, status: 'pending' };
    if (item.key) story.key = item.key;
    if (item.link) story.link = item.link;
    if (item.description) story.description = item.description;
    updates[roomPath(roomId, `stories/${id}`)] = story;
  });
  return update(ref(db), updates);
}

export function deleteStory(roomId: string, storyId: string, isCurrent: boolean) {
  const updates: Record<string, unknown> = { [roomPath(roomId, `stories/${storyId}`)]: null };
  if (isCurrent) {
    updates[roomPath(roomId, 'current')] = { revealed: false };
    updates[roomPath(roomId, 'votes')] = null;
  }
  return update(ref(db), updates);
}

export function swapOrder(roomId: string, a: StoryWithId, b: StoryWithId) {
  return update(ref(db), {
    [roomPath(roomId, `stories/${a.id}/order`)]: b.order,
    [roomPath(roomId, `stories/${b.id}/order`)]: a.order,
  });
}

// ---------- Rodada ----------

/** Torna a história a atual e abre uma votação limpa. */
export function selectStory(roomId: string, stories: StoryWithId[], storyId: string) {
  const updates: Record<string, unknown> = {
    [roomPath(roomId, 'current')]: { storyId, revealed: false },
    [roomPath(roomId, 'votes')]: null,
    [roomPath(roomId, `stories/${storyId}/status`)]: 'voting',
  };
  for (const s of stories) {
    if (s.id !== storyId && s.status === 'voting') {
      updates[roomPath(roomId, `stories/${s.id}/status`)] = s.estimate ? 'estimated' : 'pending';
    }
  }
  return update(ref(db), updates);
}

export function castVote(roomId: string, uid: string, card: string | null) {
  return set(r(roomId, `votes/${uid}`), card);
}

export function reveal(roomId: string) {
  return set(r(roomId, 'current/revealed'), true);
}

export function revote(roomId: string, storyId: string | undefined) {
  const updates: Record<string, unknown> = {
    [roomPath(roomId, 'current/revealed')]: false,
    [roomPath(roomId, 'votes')]: null,
  };
  if (storyId) updates[roomPath(roomId, `stories/${storyId}/status`)] = 'voting';
  return update(ref(db), updates);
}

export function setEstimate(roomId: string, storyId: string, card: string) {
  return update(r(roomId, `stories/${storyId}`), { status: 'estimated', estimate: card });
}
