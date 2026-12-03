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

Image metadata is stored in `data/images.json`; uploaded files are stored in
`public/uploads/`. These local data paths are excluded from Git. Use persistent
storage when deploying the app so uploads are retained across restarts.
