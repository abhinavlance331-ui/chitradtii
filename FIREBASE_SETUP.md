# Firebase Setup

1. Go to `https://console.firebase.google.com/` and create a new project.
2. Inside the project, open `Project settings` and add a `Web app`.
3. Copy the Firebase config values into a new file named `.env.local` in this project.
4. In Firebase, open `Authentication` -> `Sign-in method` and enable `Google`.
5. Add your local site URL in Firebase authorized domains.

Use these keys in `.env.local`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your-firebase-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-firebase-app-id
```

Notes:

- Citizens now sign in only with Google.
- Workers also sign in with Google, but worker sign-up still requires the code `7979`.
- The app data is still stored locally in the browser right now; Firebase is being used for authentication.
