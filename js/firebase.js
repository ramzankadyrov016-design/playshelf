// Инициализация Firebase (SDK подключается через CDN, сборщик не нужен)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Конфиг вашего проекта из Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyC9NWK8HPo3cg9bqzxTaZuriYFdyjcTCO8",
  authDomain: "playshelf-db413.firebaseapp.com",
  projectId: "playshelf-db413",
  storageBucket: "playshelf-db413.firebasestorage.app",
  messagingSenderId: "989847234579",
  appId: "1:989847234579:web:fdbd49bd9749daa9e9f7e6"
};

// E-mail администратора (должен совпадать с почтой в правилах Firestore)
export const ADMIN_EMAIL = "ramzankadyrov016@gmail.com";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);