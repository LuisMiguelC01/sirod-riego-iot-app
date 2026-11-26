import { Platform } from 'react-native';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import {
  getAuth,
  initializeAuth,
  getReactNativePersistence,
} from 'firebase/auth';
import * as AsyncStorageModule from '@react-native-async-storage/async-storage';

export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.databaseURL
);

let app = null;
let database = null;
let auth = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  database = getDatabase(app);

  if (Platform.OS === 'web') {
    auth = getAuth(app);
  } else {
    try {
      const storage =
        typeof AsyncStorageModule.createAsyncStorage === 'function'
          ? AsyncStorageModule.createAsyncStorage('sirod_auth')
          : AsyncStorageModule.default;

      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(storage),
      });
    } catch (_) {
      auth = getAuth(app);
    }
  }
}

export { app, database, auth };