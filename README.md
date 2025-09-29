Feature Timeline

This is a tiny single-page app to plan and track features for your project.

How to use

- Open `index.html` in a browser (double-click or serve with a static server).
- Add a feature name. Optionally set a target date.
- If you don't know the date, check "TBD" (this disables the date field).
- Mark a feature as Completed using the checkbox when adding/editing, or use the "Mark completed" button in the list.
- Edit or delete entries with the Edit/Delete buttons.
- Items are saved to your browser's localStorage under key `feature_timeline_v1`.

Notes & next steps

- This is a local, client-only app by default (localStorage). To enable team-wide sharing via Firebase Firestore:
	1. Create a Firebase project at https://console.firebase.google.com
	2. Add a Web App and copy its config. Create a file `firebase-config.js` next to `index.html` and set:
		 ```js
		 const FIREBASE_CONFIG = { apiKey: '...', authDomain: '...', projectId: '...', /* ... */ }
		 ```
	3. Enable Firestore and Authentication (Google sign-in recommended).
	4. Update Firestore rules to require authentication for writes (recommended). See `auth-explain.md` for a sample rule.
	5. Deploy the site to GitHub Pages (or host it anywhere static). Visitors will be able to sign in and share edits.

Alternatively: generate `firebase-config.js` automatically at deploy time (no copying/pasting)
----------------------------------------------------------------------

You can avoid committing your Firebase config to the repository by using the included
GitHub Actions workflow which generates `firebase-config.js` from encrypted repository
secrets during deploy and publishes the site to GitHub Pages.

Steps:
1. In your GitHub repo, go to Settings → Secrets → Actions and add these secrets:
	- FIREBASE_API_KEY
	- FIREBASE_AUTH_DOMAIN
	- FIREBASE_PROJECT_ID
	- FIREBASE_STORAGE_BUCKET
	- FIREBASE_MESSAGING_SENDER_ID
	- FIREBASE_APP_ID

2. Push to the `main` (or `master`) branch or run the workflow manually from
	the Actions tab. The workflow `Deploy to GitHub Pages (generate firebase-config)` will:
	- create a `firebase-config.js` at build time using your secrets,
	- deploy the repository to GitHub Pages.

3. Visitors will be able to sign in and edits will be synced to Firestore (if Firestore
	is enabled in your Firebase project and the `feature_timeline_items` collection exists).

Local testing:
- If you want to test locally without Actions, copy `firebase-config.example.js` to
  `firebase-config.js` and paste your Firebase web-app config into it. For safety, do
  this only in a private repo or a local-only branch.


- Alternately, I can implement a simple JSON export/import or a server-backed API if you prefer not to use a third-party service.

If you want me to finish the Firebase Auth UX (e.g., add a small "Only team members can edit" banner, undo/restore on delete, and confirm flows), tell me and I'll implement those next.
