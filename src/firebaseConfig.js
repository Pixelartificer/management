import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDISQx2FOJ4CWsodoL4-0UsPuzghxc1YBI",
  authDomain: "management-b628e.firebaseapp.com",
  projectId: "management-b628e",
  storageBucket: "management-b628e.firebasestorage.app",
  messagingSenderId: "934265309298",
  appId: "1:934265309298:web:970d13e7efa6e6b8445aeb"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication
export const auth = getAuth(app);

export default app;