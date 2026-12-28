# Macal

Macal is a Rwanda-focused mobile-money companion for MTN MoMo and Airtel Money.

## Stack
- Expo SDK 55 + React Native + TypeScript for the responsive interface.
- A local Expo native module with Kotlin for Android-only capabilities.
- Expo Application Services (EAS) for cloud Android builds and over-the-air JavaScript/UI updates.
- GitHub for source control and continuous integration.

## Development
The first development build is created in the cloud; Android Studio is not required on the developer's laptop.

1. Install Node.js 20.19+ and Git, or use GitHub Codespaces.
2. Install dependencies with `npm install`.
3. Run `npx expo start --dev-client` and open Macal's development build on the phone.
4. For a cloud preview APK, run `eas build --platform android --profile preview`.
5. After EAS Update is configured, publish JavaScript/UI changes with `eas update --channel preview --message "Describe the change"`.

Native Kotlin changes, permissions, and native dependency changes require a new development build. JavaScript, layout, styles, and assets can be delivered as OTA updates when compatible with the installed runtime.

## Safety and transaction design
- The app must never collect or transmit a mobile-money PIN to an AI model.
- The user reviews the recipient and amount and authorizes payment through the provider's secure flow.
- A payment is only marked successful after a trustworthy provider confirmation is received.
- Uncertain outcomes must never trigger automatic payment retries.
- Initial screens use clearly labelled sample data; no real payment is performed by the UI prototype.

## First milestones
1. Responsive Macal UI shell and navigation.
2. Cloud development APK and phone-based live UI iteration.
3. Kotlin device/SIM capability checks.
4. Safe USSD feasibility tests on physical MTN and Airtel SIMs.
5. Transaction notification/SMS ingestion and local transaction history.
