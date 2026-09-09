import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyBKpbqVI1GrExq7jFqOE1pBOq_O59XQE34',
  authDomain: 'intrusion-detection-51980.firebaseapp.com',
  projectId: 'intrusion-detection-51980',
  storageBucket: 'intrusion-detection-51980.firebasestorage.app',
  messagingSenderId: '952130866384',
  appId: '1:952130866384:web:0a3f403956d507f22462d5',
  measurementId: 'G-Q9HETHQT5Y'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

export { app, auth, db, analytics };
