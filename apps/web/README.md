# TeamHub Web

Next.js 14 (App Router) frontend for TeamHub.

## Development

From the repo root:

```bash
cp apps/web/.env.example apps/web/.env.local
npm run dev
```

The app runs at http://localhost:3000. `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SOCKET_URL` should point at the local API (`http://localhost:5000/api/v1` and `http://localhost:5000`); if unset they default to the production Railway API.

## Scripts

- `npm run dev` — start Next.js dev server on port 3000
- `npm run build` / `npm run start` — production build and serve
- `npm run lint` — ESLint
- `npm test` — Jest + Testing Library tests

See the root [`README.md`](../../README.md) for full project setup, environment variables, and architecture.
