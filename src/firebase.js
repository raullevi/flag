import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  projectId: "clean-linker-460907-p2",
  appId: "1:828700487771:web:57e2ce48bb3af5bbe30f7e",
  storageBucket: "clean-linker-460907-p2.firebasestorage.app",
  apiKey: "AIzaSyDBRmHJ3Y9TOdbyaCUw1bwSiKOi6u10fWQ",
  authDomain: "clean-linker-460907-p2.firebaseapp.com",
  messagingSenderId: "828700487771",
  measurementId: "G-TR2NNFDJ65"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

export const loginWithGoogle = () => signInWithPopup(auth, googleProvider);
export const logout = () => signOut(auth);
