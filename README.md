# Macal

Macal is a Rwanda-focused mobile-money companion for MTN MoMo and Airtel Money.

## Technology

- Expo SDK 58, React Native 0.88 and TypeScript for the responsive Android-first interface.
- A local Expo native module written in Kotlin for Android device and SIM capabilities.
- GitHub Codespaces for browser-based development.
- GitHub Actions for cloud Android APK builds.
- Expo development client for live JavaScript/UI iteration on a physical phone.

## Cloud-first workflow

No local Android Studio installation is required for the normal development workflow.

### Open the cloud workspace

1. Open the repository in GitHub.
2. Choose **Code → Codespaces → Create codespace on main**.
3. Wait for the dev container to finish creating and installing dependencies.

### Build an installable APK

Every push to `main`, pull request, or manual run can trigger the **Macal Android APK** workflow.

1. Open the repository's **Actions** tab.
2. Select **Macal Android APK**.
3. Open the successful run.
4. Download the `macal-android-development-apk` artifact.
5. Extract the ZIP and install `app-debug.apk` on the Android phone.

The APK is a development build containing the Expo development client and Macal's Kotlin module. It is for testing, not public release.

### See UI changes without reinstalling

Install the development APK once. In the Codespaces terminal run:

```bash
npm install
npx expo start --dev-client --tunnel
```

Keep the terminal running. Open Macal on the phone, choose the development server from the developer launcher, or scan the displayed QR code if prompted. JavaScript, layout and styling changes then appear through Fast Refresh.

Native Kotlin code, Android permissions, native dependencies, or app configuration changes require another Android APK build and installation.

## Current native capability

The Kotlin module currently exposes:
- Android manufacturer, model, Android version, API level and telephony capability.
- Active SIM subscription metadata after the user grants Android's `READ_PHONE_STATE` permission.

Macal does not read SIM phone numbers. The first SIM check is a device capability test, not a payment integration.

## Transaction safety rules

- Never collect, store, or send a mobile-money PIN to an AI model.
- Always show the recipient, network and amount for user review before authorization.
- The user must authorize payments through the provider's secure flow.
- A payment is successful only after trustworthy provider confirmation.
- An unknown outcome must never trigger an automatic payment retry.
- Sample balances and transactions must be clearly labelled and must never be presented as live provider data.

## Roadmap

1. Responsive home, send, activity, insights and settings screens.
2. Cloud APK pipeline and live UI development loop.
3. Physical-device SIM detection on MTN and Airtel.
4. Safe USSD feasibility tests and explicit authorization hand-off.
5. Notification/transaction confirmation ingestion.
6. Local transaction history, categorization and spending insights.
