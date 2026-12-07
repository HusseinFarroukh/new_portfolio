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

Projects can include up to 10 images; certifications use one image each. Click
a project card to open its image gallery, then click an image to open the
full-size file in a new tab. Pinned projects stay above unpinned projects; if
multiple projects are pinned, the most recently pinned appears first.

## Contact

The portfolio contact form opens the visitor's default email app with a
pre-filled message addressed to `husseinfarroukh4@gmail.com`. The visitor must
send the message from their email app. The WhatsApp button opens a chat with the
configured portfolio number.
