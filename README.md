# Vinyl Shelf

A shared record room for two people. Album artwork and 30-second previews come from Apple's iTunes Search API. Room data and optional audio uploads are stored in Vercel Blob.

There are no user accounts or Microsoft sign-in. Create a room, share its invite code with your friend, and join. A room accepts at most two people.

## Run locally

1. Install Node.js 20.9 or later.
2. Run `npm install` and `npm run dev`.
3. Open `http://localhost:3000`.

Local development needs a **private** Vercel Blob store and its `BLOB_READ_WRITE_TOKEN` in `.env.local`. `DISCOGS_TOKEN` is optional and enables pressing/variant suggestions.

## Deploy to Vercel

Import the repository into Vercel and create/connect a **private** Blob store in the project Storage settings. Vercel supplies the required storage credentials to deployments. Deploy the app, then share the invite code for your room with your friend.

Room data is stored as one private JSON blob per room; uploaded audio is private too. The app serves audio through a route that checks the requested item against the room data. There are no separate user accounts: the invite code is the room's access mechanism, and anyone with the code can request to join while the room has fewer than two members.
