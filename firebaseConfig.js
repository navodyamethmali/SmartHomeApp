// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyASoOlGA4eEp5utIRRmk4cYJZ1ZPHEwS9U",
  authDomain: "smarthomeapp-28520.firebaseapp.com",
  databaseURL:
    "https://smarthomeapp-28520-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "smarthomeapp-28520",
  storageBucket: "smarthomeapp-28520.firebasestorage.app",
  messagingSenderId: "525414721128",
  appId: "1:525414721128:web:50b112df11e781f913fddd",
  measurementId: "G-J3Z1L5YCT1",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);