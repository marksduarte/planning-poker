// Cole aqui a configuração do seu projeto Firebase
// (Console do Firebase > Configurações do projeto > Seus apps > App da Web > Configuração do SDK).
// Esses valores não são segredos: a proteção dos dados vem das regras em database.rules.json.
export const firebaseConfig = {
  apiKey: "AIzaSyCi6L1eHCmD5DoasxQZnYzu2nwEsgWR7mA",
  authDomain: "planning-poker-ftn.firebaseapp.com",
  databaseURL: "https://planning-poker-ftn-default-rtdb.firebaseio.com",
  projectId: "planning-poker-ftn",
  storageBucket: "planning-poker-ftn.firebasestorage.app",
  messagingSenderId: "1013491027863",
  appId: "1:1013491027863:web:4616a3735605fb48afbed2"
};
/** `npm run dev:emulator` usa o Firebase Emulator local em vez de um projeto real. */
export const useEmulator = import.meta.env.VITE_FIREBASE_EMULATOR === 'true';

export const isFirebaseConfigured =
  useEmulator || !Object.values(firebaseConfig).some((v) => v.includes('COLE_AQUI'));
