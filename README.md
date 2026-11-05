# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Convex sync

The app writes clinical data to local SQLite through `local-lite`. `local-lite` owns the outbox and sends batches to Convex when available; app screens do not call Convex mutations or queries directly. Demo accounts and builds without Convex URLs remain local-only.

1. Add the Convex deployment URLs to `.env` using the keys in `.env.example`.
2. Run `npm run convex:dev` and select/link the Convex deployment.
3. Run `npm run convex:auth-key` once if a key has not been generated. Keep `convex/.auth-private-key.pem` private, then set it on the linked dev deployment with `Get-Content -Raw convex/.auth-private-key.pem | npx convex env set CONVEX_AUTH_PRIVATE_KEY --deployment dev`. The matching public JWKS is stored in `convex/auth_jwks.json`.
4. Run `npm run convex:dev` again. This deploys the scoped sync functions and OAuth token exchange endpoint.
5. Restart Expo after changing `.env` so the public deployment URLs are bundled.

The token exchange endpoint validates Google, Microsoft, or GitHub access tokens with that provider, then issues a short-lived JWT. Convex derives the data owner from this verified identity. The mobile app never receives the JWT signing key. Do not commit the generated private key.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
