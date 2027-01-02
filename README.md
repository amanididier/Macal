# Macal

Macal is a Rwanda-focused mobile-money companion for MTN MoMo and Airtel Money.

## Android test build

The production-style sideload APK is built by GitHub Actions. It contains the Macal JavaScript bundle and does not need Expo Go, Metro, a development server, or a computer after installation.

1. Open the repository's **Actions** tab.
2. Open the latest successful **Macal Android APK** run.
3. Download the artifact named `macal-android-v1.0.3-clean-install`.
4. Extract the ZIP and install `app-release.apk` on an Android phone.

Each build uses a new version code. Uninstall an older Macal test build first if Android reports a package/signature conflict. Uninstalling may remove local app data.

## Current payment handoff

The app provides guarded entry flows for:
- Send money to an individual.
- Buy airtime for yourself or another Rwanda number.
- Pay a merchant code.

The user reviews the wallet, destination and amount before Macal opens Android's phone dialler. The user must select the correct SIM if prompted, follow the operator's USSD menu, verify the displayed recipient/merchant and amount, and enter their PIN only in the operator's secure prompt.

The current safe handoff uses the operator menu `*182#`. For Airtel Money merchant payments, the Airtel Rwanda customer-service guide documents `*182*8*1#`. MTN merchant payments continue through the main menu until a direct sequence is verified. Macal does not guess menu templates, embed a PIN, or claim that opening USSD means a payment succeeded.

## Permissions and privacy

This direct-install build deliberately does not declare SMS inbox, SMS receive, phone-state, or direct-call permissions. This avoids asking for access to private SMS and phone data during installation. Dual-SIM selection is left to Android's own dialler.

Consequently, SMS transaction import is temporarily unavailable in this sideload build. It will be restored only through a suitable Android permission and distribution approach. The Kotlin module's SMS methods are not exposed in the current Settings screen.

## Transaction safety

- Never collect, store, or send a mobile-money PIN to an AI model.
- Always review the wallet, recipient or merchant, and amount before continuing.
- The user authorizes the payment through the operator's own USSD flow.
- A payment is successful only after trustworthy provider confirmation.
- An unknown outcome must never trigger an automatic payment retry.
- Do not display estimated balances or sample transactions as live provider data.

## Technology

- Expo SDK 58, React Native 0.88 and TypeScript.
- Local Expo native module written in Kotlin.
- GitHub Actions cloud Android APK builds.

## Development checks

```bash
npm install
npm run typecheck
npx expo-doctor
```

Native configuration changes require a fresh APK build. The installed release APK does not require a development server.
