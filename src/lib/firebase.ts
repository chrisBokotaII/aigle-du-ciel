import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAHYovoan5bWN95SvxE_ncjJrUmYk30g64",
  authDomain: "cryptic-abacus-p2t1j.firebaseapp.com",
  projectId: "cryptic-abacus-p2t1j",
  storageBucket: "cryptic-abacus-p2t1j.firebasestorage.app",
  messagingSenderId: "68757089801",
  appId: "1:68757089801:web:e58d572c7b1c2867af52d8"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, "ai-studio-edusmartcongo-e32574f7-711c-47e5-b05c-fd89109e6ef0");
export const auth = getAuth(app);
