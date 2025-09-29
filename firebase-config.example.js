// Instead of committing your Firebase credentials into the repo, use GitHub Actions + Secrets
// to inject the Firebase web app config at deploy time. See `.github/workflows/deploy-pages.yml`.

// Recommended repository secrets (set these in GitHub -> Settings -> Secrets):
// - FIREBASE_API_KEY
// - FIREBASE_AUTH_DOMAIN
// - FIREBASE_PROJECT_ID
// - FIREBASE_STORAGE_BUCKET
// - FIREBASE_MESSAGING_SENDER_ID
// - FIREBASE_APP_ID

// If you are working locally and want to test Firestore/Auth without GitHub Actions, copy
// this file to `firebase-config.js` and replace the example values with your Firebase web app
// configuration. Example shape below:

// const FIREBASE_CONFIG = {
//   apiKey: "AIza...",
//   authDomain: "your-project.firebaseapp.com",
//   projectId: "your-project-id",
//   storageBucket: "your-project-id.appspot.com",
//   messagingSenderId: "...",
//   appId: "1:...:web:..."
// };

