const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc, getDoc, getDocs, collection } = require("firebase/firestore");

const firebaseConfig = {
    apiKey: process.env.FIREBASE_KEY,
    authDomain: process.env.FIREBASE_AUTH,
    projectId: process.env.FIREBASE_PROJECT,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

module.exports = { db, doc, setDoc, getDoc, getDocs, collection };
