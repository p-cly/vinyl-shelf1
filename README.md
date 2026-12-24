# Vinyl Shelf

A shared record room for two people. Album artwork and 30-second previews come from Apple's iTunes Search API. Room data and optional audio uploads are stored in Vercel Blob.

There are no user accounts or Microsoft sign-in. Create a room, share its invite code with your friend, and join. A room accepts at most two people.

## Run locally

1. Install Node.js 20.9 or later.
2. Run `npm install` and `npm run dev`.
3. Open `http://localhost:3000`.

Local development needs a Vercel Blob read/write token in `.env.local`. Create a Blob store in the Vercel project and copy its `BLOB_READ_WRITE_TOKEN` value. `DISCOGS_TOKEN` is optional and enables pressing/variant suggestions.

## Deploy to Vercel

Import the repository into Vercel and create/connect a Blob store in the project Storage settings. Vercel supplies `BLOB_READ_WRITE_TOKEN` to deployments. Deploy the app, then share the invite code for your room with your friend.

Room data is stored as one JSON blob per room. Uploaded audio files are public Blob URLs, protected from upload by the room's invite-session token. Anyone with a room code can request to join while the room has fewer than two members.
