Firebase Auth & Firestore rules (recommended)

1) Quick setup steps
- Create a Firebase project at https://console.firebase.google.com
- Add a Web App and copy the config into `firebase-config.js` (based on `firebase-config.example.js`).
- Enable Firestore and at least one Authentication provider (e.g., Google).

2) Recommended Firestore rules (require authenticated users for writes)

// Firestore rules - restrict writes to authenticated users
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /feature_timeline_items/{itemId} {
      allow read: if true;                     // anyone can read
      allow create, update, delete: if request.auth != null; // only authenticated users
    }
  }
}

3) Optional: make writes only allowed for a whitelist of user emails
- Replace the allow create/update/delete line with:

      allow create, update, delete: if request.auth != null && request.auth.token.email in ['alice@example.com', 'bob@example.com'];

4) Notes
- Do not publish a `firebase-config.js` in a public repo if your rules allow unauthenticated writes.
- Require Auth for writes to prevent anonymous public edits and spam.

Note: Even when using the GitHub Actions workflow to inject `firebase-config.js` at deploy time,
you must still configure Firestore security rules in the Firebase Console to prevent unwanted
public writes. The workflow only injects runtime config — it does not manage or alter rules.

5) If you want, I can wire Firebase Auth Google sign-in into the page so sign-in is one click for your team.