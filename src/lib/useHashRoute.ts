import { useEffect, useState } from 'react';
import { normalizeRoomId } from './roomId';

export type Route = { name: 'home' } | { name: 'room'; roomId: string };

export function parseHash(hash: string): Route {
  const m = /^#\/sala\/([^/?#]+)/i.exec(hash);
  const id = m ? normalizeRoomId(decodeURIComponent(m[1])) : null;
  return id ? { name: 'room', roomId: id } : { name: 'home' };
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function goToRoom(roomId: string) {
  window.location.hash = `#/sala/${roomId}`;
}

export function goHome() {
  window.location.hash = '#/';
}

export function roomUrl(roomId: string) {
  return `${window.location.origin}${window.location.pathname}#/sala/${roomId}`;
}
