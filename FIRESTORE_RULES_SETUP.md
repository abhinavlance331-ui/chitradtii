1. Open `https://console.firebase.google.com/`.
2. Open your project `community-portal-5d362`.
3. Go to `Firestore Database` -> `Rules`.
4. Replace the existing rules with the contents of `firestore.rules`.
5. Click `Publish`.

Notes:

- This ruleset is designed to make your current client-side app work.
- It is not fully secure for production because your app updates shared collections directly from the browser.
- A stronger production setup would move sensitive writes like upvotes, submissions, tokens, and stats updates into server code or Cloud Functions.
