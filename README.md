# Milestone

Offline-first child health, growth, vaccine, medication, and milestone tracker built with **Expo**, **React Native**, **local-lite**, and **Convex**.

## Highlights

- **Offline-first local SQLite** via `local-lite` — children, milestones, vaccines, medications, growth records, teeth, visits, symptoms, doctors, and family state all work without an internet connection.
- **Email-unified auth** — sign in with Local or Google using the same email and keep the same local vault and cloud sync identity.
- **Optional Convex Cloud Sync** — opt-in delta sync, offline action outbox, and photo uploads via Convex File Storage.
- **Fast on-device search & reminders** — SQLite FTS5 health record search, local medication/milestone reminders, and exportable PDF health summaries.

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables (optional for offline/demo use)**

   Copy `.env.example` to `.env.local` and fill in any OAuth or Convex URLs you want to enable.

3. **Start the app**

   ```bash
   npx expo start
   ```

## Scripts

```bash
npm run dev         # Start Expo dev server (clear cache)
npm run typecheck   # TypeScript typecheck (tsc --noEmit)
npm run lint        # ESLint via Expo
npm test            # local-lite integration & stress tests
npm run convex:dev  # Deploy/watch Convex backend functions
```

## Convex Cloud Sync Setup

The app writes all health data to local SQLite through `local-lite`. When Cloud Sync is enabled, `local-lite` syncs batches and file uploads to Convex automatically. Demo accounts and builds without Convex URLs stay local-only.

1. Add `EXPO_PUBLIC_CONVEX_URL` and `EXPO_PUBLIC_CONVEX_AUTH_URL` to `.env.local`.
2. Run `npm run convex:dev` to link your Convex deployment.
3. Generate an auth signing key once with `npm run convex:auth-key` (keep `convex/.auth-private-key.pem` private) and set it in Convex:
   ```powershell
   Get-Content -Raw convex/.auth-private-key.pem | npx convex env set CONVEX_AUTH_PRIVATE_KEY --deployment dev
   ```
4. Run `npm run convex:dev` (or `npm run convex:deploy`) to push `convex/auth.ts`, `convex/sync.ts`, `convex/families.ts`, `convex/files.ts`, and `convex/emails.ts`.
5. Restart Expo after changing `.env.local`.

For web deployments, set the Convex environment variable `CORS_ALLOWED_ORIGINS`
to the exact comma-separated browser origins that should access the HTTP auth
endpoints. Native mobile requests do not require a CORS origin.
