// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword,sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-auth.js";
import { getFirestore, collection, getDocs, doc, getDoc, addDoc, updateDoc, deleteDoc, Timestamp ,setDoc, query, where, orderBy} from "https://www.gstatic.com/firebasejs/9.6.10/firebase-firestore.js";

// ====== Firebase Config ======

const firebaseConfig = {
    apiKey: "AIzaSyATSZaVVk1O0MJpWM3I2cyTsKyk6Axykoo",
    authDomain: "gym-management-system-27f0d.firebaseapp.com",
    databaseURL: "https://gym-management-system-27f0d-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "gym-management-system-27f0d",
    storageBucket: "gym-management-system-27f0d.appspot.com",
    messagingSenderId: "248364396525",
    appId: "1:248364396525:web:2a79eef310ce8281f541e4",
    measurementId: "G-V4W7Y3MPHL"
};

// ====== Initialize Firebase ======
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ====== Loader Functions ======
function showLoader(message = "Processing...") {
    const loader = document.getElementById("loader");
    if (!loader) return;
    loader.querySelector("p").textContent = message;
    loader.classList.remove("hidden");
}

function hideLoader() {
    const loader = document.getElementById("loader");
    if (!loader) return;
    loader.classList.add("hidden");
}

// ====== Export for other modules ======
export {
    app,
    auth,
    db,
    collection, getDocs, doc, getDoc, addDoc, updateDoc, deleteDoc, Timestamp,setDoc, query, where,orderBy,
    createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail,
    showLoader, hideLoader
};
