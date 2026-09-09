import { auth, db } from '../config/firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  serverTimestamp 
} from 'firebase/firestore';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { api } from './api';

export const firebaseService = {
  projectId: 'intrusion-detection-51980',

  async getFirestoreCounts() {
    try {
      const [storesSnap, ratingsSnap, usersSnap] = await Promise.all([
        getDocs(collection(db, 'stores')).catch(() => null),
        getDocs(collection(db, 'ratings')).catch(() => null),
        getDocs(collection(db, 'users')).catch(() => null)
      ]);

      return {
        connected: true,
        storesCount: storesSnap ? storesSnap.size : 0,
        ratingsCount: ratingsSnap ? ratingsSnap.size : 0,
        usersCount: usersSnap ? usersSnap.size : 0,
        error: null
      };
    } catch (err) {
      return {
        connected: true,
        storesCount: 0,
        ratingsCount: 0,
        usersCount: 0,
        error: err.message
      };
    }
  },

  async syncAllToFirestore() {
    try {
      const storesRes = await api.getStores({ limit: 100 }).catch(() => ({ stores: [] }));
      const stores = storesRes.stores || [];

      let syncedStores = 0;
      for (const store of stores) {
        await setDoc(doc(db, 'stores', String(store.id)), {
          id: store.id,
          name: store.name,
          email: store.email,
          address: store.address,
          overallRating: store.overallRating,
          totalRatings: store.totalRatings,
          syncedAt: serverTimestamp()
        }, { merge: true });
        syncedStores++;
      }

      let users = [];
      try {
        const usersRes = await api.getUsers({ limit: 100 });
        users = usersRes.users || [];
      } catch {
        users = [];
      }

      let syncedUsers = 0;
      for (const user of users) {
        await setDoc(doc(db, 'users', String(user.id)), {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          address: user.address,
          syncedAt: serverTimestamp()
        }, { merge: true });
        syncedUsers++;
      }

      return {
        success: true,
        syncedStores,
        syncedUsers,
        message: `Successfully synced ${syncedStores} stores and ${syncedUsers} users to Firebase Firestore.`
      };
    } catch (err) {
      return {
        success: false,
        error: err.message,
        code: err.code || 'UNKNOWN_ERROR',
        message: err.code === 'permission-denied'
          ? 'Permission Denied: Please set Firestore Security Rules to Test Mode (allow read, write: if true;) in Firebase Console.'
          : err.message
      };
    }
  },

  async syncRatingToFirestore(storeId, ratingValue, userId) {
    try {
      const ratingId = `${userId}_${storeId}`;
      await setDoc(doc(db, 'ratings', ratingId), {
        userId,
        storeId,
        rating: ratingValue,
        syncedAt: serverTimestamp()
      }, { merge: true });
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  async syncAuthWithFirebase(email, password, isSignup = false) {
    try {
      if (isSignup) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        return { success: true, uid: cred.user.uid };
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        return { success: true, uid: cred.user.uid };
      }
    } catch (err) {
      return {
        success: false,
        code: err.code,
        message: err.message
      };
    }
  },

  async signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    return {
      uid: result.user.uid,
      email: result.user.email,
      displayName: result.user.displayName,
      photoURL: result.user.photoURL
    };
  }
};
