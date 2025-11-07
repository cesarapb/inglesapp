
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// User's web app's Firebase configuration from inglesapp-be771.
const firebaseConfig = {
  apiKey: "AIzaSyCxakIInGvtS15hsD7jgd2ludAkcZtrVsM",
  authDomain: "inglesapp-be771.firebaseapp.com",
  projectId: "inglesapp-be771",
  storageBucket: "inglesapp-be771.firebasestorage.app",
  messagingSenderId: "307343394601",
  appId: "1:307343394601:web:7aea2429d084670f93d938"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export the auth and firestore instances to be used throughout the app
export const auth = getAuth(app);
export const db = getFirestore(app);