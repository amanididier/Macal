# Macal reverse-engineering findings — 31 December 2026

This report records findings from static inspection of the uploaded APKs and the current Macal repository. It deliberately separates confirmed implementation details from hypotheses and items still requiring device testing.

## Source artifacts

- `eBara.apk`: package `com.amax.finance`, version `2.1.0`, versionCode `13`. The APK archive is readable and contains four DEX files.
- `Nokanda.apk`: package `com.hexakomb.nokanda`, version `2.0.13`, versionCode `2026122103`. The uploaded file has an invalid/missing ZIP central directory and is truncated: the final DEX entry declares 4,098,920 bytes but only 3,451,108 bytes are present (647,812 bytes missing). The manifest and earlier DEX files were still recoverable from local ZIP headers.

## eBara — confirmed SMS implementation

### Manifest
The manifest requests:
- `android.permission.READ_SMS`
- `android.permission.RECEIVE_SMS`

### Custom native module
DEX inspection identifies `expo.modules.momosmsinbox.MomoSmsInboxModule`, a custom Expo/Kotlin module. Its module definition registers:
- Module name: `MomoSmsInbox`
- Event: `onSmsReceived`
- Async function: `getInboxMessagesAsync`

### Inbox query
The compiled implementation:
- Checks `android.permission.READ_SMS`.
- Queries `Telephony.Sms.Inbox.CONTENT_URI`.
- Reads `_id`, `address`, `body`, `date`, `date_sent`, `read`, `thread_id`, and `type`.
- Sorts newest first using `date DESC`.
- Uses the error text `SMS read permission was not granted` when permission is absent.

### Incoming SMS listener
The compiled implementation has `attachReceiver` and `detachReceiver` methods. The manifest does not declare a dedicated SMS broadcast receiver; the listener is registered dynamically by the app's native module while its process is active. The JavaScript bundle says messages received while the app is closed are picked up when the inbox is scanned after reopening. The receiver:
- Checks for `android.permission.RECEIVE_SMS`.
- Listens for `android.provider.Telephony.SMS_RECEIVED`.
- Extracts `address`, `body`, `date`, `dateSent`, `read`, `threadId`, and `type`.
- Emits those fields through `onSmsReceived`.

This is strong evidence of a real inbox-reader plus incoming-SMS event module. The JavaScript bundle also contains transaction-recognition patterns for incoming transfers (e.g. received from), outgoing transfers (sent to/for), payment confirmations, withdrawals, cash deposits, Mokash deposits, and airtime/bundle purchases. It includes separate fee/charge, balance and reference/TXID extraction patterns. These are wording patterns, not proof that every carrier message variant is covered; exact sender allowlists and live examples still need validation.

The bundle exposes a local SQLite transactions table with fields: `id`, `accountId`, `type`, `amount`, `currency`, `sender`, `receiver`, `description`, `category`, `date`, `time`, `rawSms`, `transactionId`, `balance`, and `fee`. It creates date/time and account indexes and a unique index on transaction ID. This provides a useful reference data model for Macal.

## Nokanda — confirmed USSD handoff

### Manifest
The manifest requests `android.permission.CALL_PHONE`. It does not request `READ_SMS` or `RECEIVE_SMS`.

### Framework and method-channel evidence
The package is a Flutter app. Its native DEX includes a method-channel handler with the method name `dialUssd`. The handler reads an argument named `code`; its bytecode string references include:
- `tel:`
- `encode(...)`
- `android.intent.action.CALL`
- `telecom` / `TelecomManager`

This confirms a native direct-call handoff for a supplied USSD code: the method encodes the supplied `code`, builds a `tel:` URI, obtains `TelecomManager`, and invokes `TelecomManager.placeCall`; its bytecode also contains an `ACTION_CALL` Intent path. This matches the observed one-launch shortcut approach and is more specific than simply opening the dialer. The exact operator transaction templates and the Dart-side UI/template logic cannot yet be confirmed because the uploaded APK is truncated before its final DEX completes and has no usable ZIP central directory.

## Macal repository baseline

At the inspected `main` revision, Macal is an Expo SDK 58 / React Native 0.88 app with a Kotlin Expo module. The module previously exposed only device profile and active SIM subscription metadata. The Send screen was a review-only prototype; no real transaction was initiated. The app manifest only declared `READ_PHONE_STATE`.

## Implementation plan

1. Add a user-consented SMS inbox scan and foreground incoming-SMS listener to Macal's Kotlin module.
2. Keep SMS data local; show candidate messages for review and do not automatically treat them as verified transactions.
3. Add a reusable USSD template renderer with strict placeholder validation.
4. Add both a dialer handoff (`ACTION_DIAL`) and an explicit direct USSD handoff (`ACTION_CALL`), gated by Android permission and an explicit user action.
5. Do not add MTN/Airtel transaction templates until exact strings have been recovered and tested against the correct SIM/operator.
6. Obtain intact APKs and real, redacted SMS examples to finish reverse engineering and write accurate parsers.

## Safety and distribution notes

- The user must review network, recipient/merchant code and amount before starting a transaction.
- Macal must never collect or store a mobile-money PIN or automate PIN entry.
- A launched USSD request is not proof of payment. Only trustworthy provider confirmation should mark a transaction successful.
- Android SMS permissions are restricted by Google Play policy. A direct development APK can be used for controlled testing, but a Play Store release needs a separate policy/eligibility review and possibly a different ingestion path.
- The current SMS listener is attached while the Macal process is running. Inbox scanning can reconcile messages after reopening; persistent background ingestion needs additional design and device testing.
