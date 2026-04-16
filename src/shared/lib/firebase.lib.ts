import { initializeApp, getApps, type FirebaseApp } from "firebase/app";

const firebaseConfig = {
  apiKey: process.env.PUBLIC_APP_FIREBASE_API_KEY,
  authDomain: process.env.PUBLIC_APP_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.PUBLIC_APP_FIREBASE_DATABASE_URL,
  projectId: process.env.PUBLIC_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.PUBLIC_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.PUBLIC_APP_MESSAGING_SENDER_ID,
  appId: process.env.PUBLIC_APP_FIREBASE_APP_ID,
  measurementId: process.env.PUBLIC_APP_MEASUREMENT_ID,
} as const;

let firebaseApp: FirebaseApp | null = null;

export const getFirebaseApp = (): FirebaseApp => {
  if (firebaseApp) {
    return firebaseApp;
  }

  try {
    const nonEmptyConfigKeys = Object.entries(firebaseConfig).filter(
      ([, value]) => Boolean(value),
    );

    console.log("firebaseConfig", {
      keysPresent: nonEmptyConfigKeys.map(([key]) => key),
    });

    const existingApps = getApps();
    if (existingApps.length > 0) {
      firebaseApp = existingApps[0] as FirebaseApp;
      console.log("firebaseInitStatus", {
        success: true,
        source: "existingApp",
      });
      return firebaseApp;
    }

    firebaseApp = initializeApp(firebaseConfig);
    console.log("firebaseInitStatus", {
      success: true,
      source: "initializeApp",
    });

    return firebaseApp;
  } catch (error) {
    console.log("firebaseInitStatus", {
      success: false,
      error: error instanceof Error ? error.message : "Unknown Firebase init error",
    });
    throw error;
  }
};

