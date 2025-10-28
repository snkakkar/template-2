import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyClQFlwVMAoyhijQr1HATyPSh0asGEOSYA",
  authDomain: "usefullapp-ccec0.firebaseapp.com",
  projectId: "usefullapp-ccec0",
  storageBucket: "usefullapp-ccec0.appspot.com",
  messagingSenderId: "164991088141",
  appId: "1:164991088141:web:e87e64abe2747952eb8744",
};

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
