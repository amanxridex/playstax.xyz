// Firebase v10 Modular SDK Initialization
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, collection, query, orderBy, limit, onSnapshot } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCsqLHqtmpR8wFnJ2WaSjjETQHcBhXn7oE",
  authDomain: "playstax-bd129.firebaseapp.com",
  projectId: "playstax-bd129",
  storageBucket: "playstax-bd129.firebasestorage.app",
  messagingSenderId: "1006812703980",
  appId: "1:1006812703980:web:9cd3a56e5fc5093f0589c9",
  measurementId: "G-B81X0QHZ92"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

export { auth, db, provider, signInWithPopup, signOut, onAuthStateChanged, doc, setDoc, getDoc, collection, query, orderBy, limit, onSnapshot };
