# HOMEBOOK EAS Update setup

HOMEBOOK uses EAS Build for installable binaries and EAS Update for compatible JavaScript and asset updates. An EAS Update does not replace a native rebuild when native dependencies, permissions, config plugins, or other native code change.

## One-time project setup

The repository intentionally does not contain an Expo project ID or access token. The project owner must link the app to the correct Expo account before publishing is enabled.

1. Install dependencies: `npm ci`.
2. Authenticate with the Expo account that will own HOMEBOOK: `npx eas-cli@latest login`.
3. Link/create the intended Expo project: `npx eas-cli@latest init`.
4. Install the SDK-compatible native update module: `npx expo install expo-updates`.
5. Configure EAS Update: `npx eas-cli@latest update:configure`.
6. Confirm the generated `app.json` includes `expo.extra.eas.projectId`, `expo.updates.url`, and `expo.runtimeVersion`. Confirm `package.json` and the lockfile include `expo-updates`.
7. Commit the generated configuration and lockfile changes through a branch and PR.
8. Create an Expo access token and add it to GitHub repository Settings → Secrets and variables → Actions as `EXPO_TOKEN`.

Do not copy a project ID from another Expo app. The project ID must belong to the HOMEBOOK project in the intended Expo account.

## Publishing from GitHub

After the one-time setup is merged and a compatible EAS build has been installed on a test device:

1. Open the repository's Actions tab.
2. Select **HOMEBOOK EAS Update**.
3. Choose `preview` for tester builds or `production` for production builds.
4. Enter a concise update message and run the workflow.

The workflow validates the project ID, update URL, runtime version, and `expo-updates` dependency before publishing. It fails closed if setup is incomplete.

## Runtime and safety rules

- Preview and production builds use separate EAS channels.
- EAS Update only applies to builds with a compatible runtime version and channel.
- JavaScript, styles, and compatible assets can be updated over the air.
- Changes requiring new native code or native configuration require a new EAS Build.
- Expo Go is not a substitute for testing EAS Update delivery; use an installed EAS preview/development build.
- Never commit `EXPO_TOKEN`, provider credentials, signing keys, or other secrets.

References:
- https://docs.expo.dev/eas-update/getting-started/
- https://docs.expo.dev/eas-update/github-actions/
- https://docs.expo.dev/accounts/programmatic-access/
