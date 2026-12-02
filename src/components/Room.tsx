import { useEffect, useRef, useState } from 'react';
import { keepPresence, removeParticipant, saveParticipant } from '../lib/firebase';
import { loadProfile, saveProfile, type Profile } from '../lib/profile';
import { goHome, roomUrl } from '../lib/useHashRoute';
import { useDerived, useRoomData } from '../lib/useRoomState';
import { copyText } from '../lib/clipboard';
import { ROLE_LABEL } from '../lib/types';
import ProfileForm from './ProfileForm';
import StoriesPanel from './StoriesPanel';
import Board from './Board';

interface Props {
  roomId: string;
  uid: string;
}

export default function Room({ roomId, uid }: Props) {
  const { room, error } = useRoomData(roomId);
  const d = useDerived(room, uid);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [removed, setRemoved] = useState(false);
  const wasJoined = useRef(false);
  const joined = !!d.me;

  // Mantém a presença enquanto o participante existir na sala.
  useEffect(() => {
    if (!joined) return;
    return keepPresence(roomId, uid);
  }, [joined, roomId, uid]);

  // Detecta remoção pelo facilitador.
  useEffect(() => {
    if (joined) wasJoined.current = true;
    else if (wasJoined.current && room) {
      wasJoined.current = false;
      setRemoved(true);
    }
  }, [joined, room]);

  useEffect(() => {
    document.title = `Sala ${roomId} · Poker Plain`;
    return () => {
      document.title = 'Poker Plain';
    };
  }, [roomId]);

  async function join(p: Profile) {
    saveProfile(p);
    await saveParticipant(roomId, uid, {
      name: p.name,
      role: p.role,
      joinedAt: d.me?.joinedAt ?? Date.now(),
    });
    setRemoved(false);
    setEditing(false);
  }

  async function leave() {
    wasJoined.current = false;
    await removeParticipant(roomId, uid);
    goHome();
  }

  async function copyLink() {
    if (await copyText(roomUrl(roomId))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  if (error) {
    return (
      <main className="center-page">
        <div className="panel narrow">
          <h1>Erro ao acessar a sala</h1>
          <pre className="error-box">{error}</pre>
          <button className="btn" onClick={goHome}>Voltar ao início</button>
        </div>
      </main>
    );
  }
  if (room === undefined) {
    return <main className="center-page"><p className="muted">Carregando sala…</p></main>;
  }
  if (room === null || !room.meta) {
    return (
      <main className="center-page">
        <div className="panel narrow">
          <h1>Sala não encontrada</h1>
          <p className="muted">Confira o código <strong>{roomId}</strong> ou crie uma sala nova.</p>
          <button className="btn primary" onClick={goHome}>Voltar ao início</button>
        </div>
      </main>
    );
  }

  if (!d.me) {
    return (
      <main className="center-page">
        <div className="panel narrow">
          <p className="eyebrow">Sala {roomId}</p>
          <h1>Entrar na sala</h1>
          {removed && (
            <p className="notice">Você foi removido da sala pelo facilitador. Pode entrar de novo se quiser.</p>
          )}
          <ProfileForm initial={loadProfile()} submitLabel="Entrar" onSubmit={join} />
        </div>
      </main>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={goHome} title="Início">🃏 Poker Plain</button>
        <div className="room-code">
          <span className="muted">Sala</span>
          <strong>{roomId}</strong>
          <button className="btn small" onClick={copyLink}>{copied ? 'Link copiado!' : 'Copiar link'}</button>
        </div>
        <div className="me">
          <button className="chip-btn" onClick={() => setEditing(true)} title="Editar nome e papel">
            <span className="me-name">{d.me.name}</span>
            <span className={`role-tag ${d.me.role}`}>{ROLE_LABEL[d.me.role]}</span>
          </button>
          <button className="btn ghost small" onClick={leave}>Sair</button>
        </div>
      </header>

      <div className="layout">
        <StoriesPanel roomId={roomId} d={d} />
        <Board roomId={roomId} uid={uid} d={d} />
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(false)}>
          <div className="panel narrow" role="dialog" aria-label="Editar perfil" onClick={(e) => e.stopPropagation()}>
            <h2>Editar perfil</h2>
            <ProfileForm
              initial={{ name: d.me.name, role: d.me.role }}
              submitLabel="Salvar"
              onSubmit={join}
              onCancel={() => setEditing(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
