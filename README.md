# Hussein Farroukh - Portfolio

## Run locally

1. Install Node.js and npm.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and set a private `DASHBOARD_PASSWORD`.
4. Start the app with `npm run dev`.
5. Open `http://localhost:3000`.

Open `/login` to sign in to the dashboard. The dashboard lets you add project and
certification images, which appear on the public portfolio page.

## Image storage

Image uploads use Vercel Blob so files up to 50 MB are sent directly from the
browser instead of through a Vercel Function request. In Vercel, create a
**public** Blob store under **Storage**, connect it to this project, and select
**Add a read-write token env var to this connection**. This provides the
`BLOB_READ_WRITE_TOKEN` required to authorize browser uploads. Connect the store
to the Production and Preview environments you use. For local development,
connect Development and add the token to `.env.local`.

Pinned images stay above unpinned images in the public galleries. If multiple
images are pinned, the most recently pinned image appears first.
