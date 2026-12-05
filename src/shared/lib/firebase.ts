import { initializeApp, type FirebaseOptions } from "firebase/app";

// Web config secret కాదు: ఇది browser కి వెళ్తుంది. రక్షణ Firestore rules ఇస్తాయి.
const firebaseConfig: FirebaseOptions = {
  apiKey: "AIzaSyAVZbIfp7py0rtUwDrif7zIoTKV7BSwL7Y",
  // firebaseapp.com కాదు: iPhone Safari login కి site domain నే ఉండాలి
  authDomain: "weatblog.web.app",
  projectId: "weatblog",
  storageBucket: "weatblog.firebasestorage.app",
  messagingSenderId: "985121480009",
  appId: "1:985121480009:web:3f696e26483342a6c14e98",
};

// ఇక్కడ app మాత్రమే. auth → features/auth, Firestore → shared/lib/db.ts
export const app = initializeApp(firebaseConfig);
