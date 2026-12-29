# Nakama setup

## Run it locally
1. `npm create vite@latest nakama -- --template react`, then `cd nakama`.
2. `npm install lucide-react`, and add Tailwind using the Vite steps at tailwindcss.com/docs.
3. Replace `src/App.jsx` with `Nakama.jsx`, then `npm run dev`.

## Go live with Supabase
1. Create a project, run `npm install @supabase/supabase-js`, and create the client with your project URL and public (anon or publishable) key. Never ship the secret/service key.
2. **Auth.** Enable the Email and Phone providers. Phone needs an SMS provider such as Twilio. In the `auth` object:
   - `signUp`: `supabase.auth.signUp({ email, password })` or `({ phone, password })`
   - verify phone: `supabase.auth.verifyOtp({ phone, token, type: 'sms' })` (add a code input)
   - `logIn`: `supabase.auth.signInWithPassword(...)`
   - `logOut`: `supabase.auth.signOut()`
   - session: `getSession()` and `onAuthStateChange()`; delete `hash`
3. **Tables.** `profiles`, `posts`, `likes` (unique on post_id + user_id), `comments`, `rooms`, `room_members`, `messages`. Store likes and comments as rows, not arrays on the post.
4. **Row Level Security.** Turn it on for every table. People may write only their own rows, and only room members may read DM messages.
5. **Media.** Create a `media` bucket and upload with `supabase.storage.from('media').upload(userId + '/' + fileName, file)`. Add a policy limiting each user to their own folder, set size and type limits, and save the file URL in `posts`.
6. **Chat.** Insert into `messages`, add that table to the `supabase_realtime` publication, then subscribe:

```js
const channel = supabase.channel('room-' + roomId)
  .on('postgres_changes',
    { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
    ({ new: msg }) => setMessages((m) => [...m, msg]))
  .subscribe();
// cleanup: supabase.removeChannel(channel)
```

## Firebase instead
Use Firebase Authentication (email/password; phone sign-in uses SMS codes with reCAPTCHA), Firestore for data, Cloud Storage for media, and `onSnapshot` for live chat. Write Security Rules for both Firestore and Storage. Check current pricing, since Storage and SMS may require the paid Blaze plan.

## Before inviting people
Add reporting, blocking and content moderation, and compress video before upload.
