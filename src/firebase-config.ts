// Cole aqui a configuração do seu projeto Firebase
// (Console do Firebase > Configurações do projeto > Seus apps > App da Web > Configuração do SDK).
// Esses valores não são segredos: a proteção dos dados vem das regras em database.rules.json.
export const firebaseConfig = {
  apiKey: 'COLE_AQUI',
  authDomain: 'COLE_AQUI.firebaseapp.com',
  databaseURL: 'https://COLE_AQUI-default-rtdb.firebaseio.com',
  projectId: 'COLE_AQUI',
  storageBucket: 'COLE_AQUI.appspot.com',
  messagingSenderId: 'COLE_AQUI',
  appId: 'COLE_AQUI',
};

/** `npm run dev:emulator` usa o Firebase Emulator local em vez de um projeto real. */
export const useEmulator = import.meta.env.VITE_FIREBASE_EMULATOR === 'true';

export const isFirebaseConfigured =
  useEmulator || !Object.values(firebaseConfig).some((v) => v.includes('COLE_AQUI'));
