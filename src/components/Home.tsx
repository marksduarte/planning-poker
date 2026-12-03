import { useState, type FormEvent } from 'react';
import { createRoom } from '../lib/firebase';
import { normalizeRoomId } from '../lib/roomId';
import { goToRoom } from '../lib/useHashRoute';

export default function Home() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCreate() {
    setBusy(true);
    setError(null);
    try {
      goToRoom(await createRoom());
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  function onJoin(e: FormEvent) {
    e.preventDefault();
    const id = normalizeRoomId(code);
    if (!id) {
      setError('Código inválido. Ele tem 6 caracteres, como K7P-Q2X.');
      return;
    }
    goToRoom(id);
  }

  return (
    <main className="center-page">
      <div className="panel narrow home">
        <div className="brand-mark" aria-hidden="true">
          <span className="mini-card">5</span>
          <span className="mini-card tilt">8</span>
        </div>
        <h1>Poker Pain</h1>
        <p className="muted">Planning poker para estimar as histórias da sprint, em tempo real, com suor e lágrimas.</p>

        <button className="btn primary block" onClick={onCreate} disabled={busy}>
          {busy ? 'Criando…' : 'Criar sala'}
        </button>

        <div className="divider"><span>ou entre com um código</span></div>

        <form onSubmit={onJoin} className="row">
          <input
            aria-label="Código da sala"
            placeholder="K7P-Q2X"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="code-input"
            autoCapitalize="characters"
            autoComplete="off"
          />
          <button className="btn" type="submit">Entrar</button>
        </form>
        {error && <p className="error-text">{error}</p>}
      </div>
    </main>
  );
}
