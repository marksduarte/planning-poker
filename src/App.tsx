import { useEffect, useState } from 'react';
import { isFirebaseConfigured } from './firebase-config';
import { watchAuth } from './lib/firebase';
import { useHashRoute } from './lib/useHashRoute';
import Home from './components/Home';
import Room from './components/Room';
import SetupNotice from './components/SetupNotice';

export default function App() {
  if (!isFirebaseConfigured) return <SetupNotice />;
  return <ConfiguredApp />;
}

function ConfiguredApp() {
  const route = useHashRoute();
  const [uid, setUid] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(
    () =>
      watchAuth((id, err) => {
        if (err) setAuthError(err.message);
        else setUid(id);
      }),
    [],
  );

  if (authError) {
    return (
      <main className="center-page">
        <div className="panel narrow">
          <h1>Não foi possível conectar</h1>
          <p className="muted">
            Verifique se a autenticação anônima está ativada no Firebase.
          </p>
          <pre className="error-box">{authError}</pre>
        </div>
      </main>
    );
  }
  if (!uid) return <main className="center-page"><p className="muted">Conectando…</p></main>;

  return route.name === 'room' ? <Room key={route.roomId} roomId={route.roomId} uid={uid} /> : <Home />;
}
