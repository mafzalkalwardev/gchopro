# Android gateway

The gateway application id is `com.gchopro.gateway`. It is not distributed on the Play Store. Install a release APK that you signed.

## Permissions

The app asks for:

- `INTERNET`
- `SEND_SMS`, `RECEIVE_SMS`, and `READ_SMS` (inbox sync needs `READ_SMS`)
- `READ_PHONE_STATE` and `READ_PHONE_NUMBERS`
- `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_DATA_SYNC`, and `POST_NOTIFICATIONS`
- `RECEIVE_BOOT_COMPLETED` and `WAKE_LOCK`
- `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`

On Android 13 and newer the activity also requests notification permission. On Android 15 and newer, restricted settings may block the SMS role until the operator allows the app in system settings.

## Battery

Turn off battery optimization for the gateway. A manufacturer battery saver that freezes the process will stop heartbeats, and the desk will mark the phone offline after `health.offline_after_seconds` (seeded at 90).

## SMS limiter

Android's own SMS limiter is about 30 messages in 30 minutes. The default policy allows about 50 messages an hour on a SIM. The phone's limiter is tighter than that policy. When Android shows the limit prompt, the app reports `sms_limit_prompt_shown`. That is a handset limit, not a reason to move the SIM's queue.

## Signed release

The gateway already installed on the paired phone is signed with the keystore at `%USERPROFILE%\.android\debug.keystore`. A copy for release builds is `%USERPROFILE%\.gchopro\gateway-release.keystore`. Both files are the same update key. Its certificate SHA-256 is `F0:EB:F9:30:E4:36:AB:9A:DE:72:58:6A:53:86:68:19:DB:B9:B4:D3:57:E2:18:4B:E7:5A:A6:7F:43:B2:03:C8`. A different keystore would not install over the app that is on the phone. `*.jks` and `*.keystore` are gitignored.

`android/keystore.properties` is also gitignored. Point it at that same keystore:

```text
storeFile=C:/Users/you/.android/debug.keystore
storePassword=
keyAlias=
keyPassword=
```

Environment variables override the file: `GCHOPRO_KEYSTORE`, `GCHOPRO_KEYSTORE_PASSWORD`, `GCHOPRO_KEY_ALIAS`, `GCHOPRO_KEY_PASSWORD`.

From `android/`:

```text
./gradlew assembleRelease
```

The APK is under `android/app/build/outputs/apk/release/`. Without the file or the variables, `assembleRelease` stays unsigned and `assembleDebug` is unchanged. CI does not sign a release.

## On a phone

These checks are for a person with the handset. They are not claimed by CI.

- [ ] Pairing succeeds and both SIM slots appear.
- [ ] A portal send is delivered from the assigned SIM.
- [ ] An inbound SMS appears on the portal thread.
- [ ] Denying battery optimization shows the phone offline after the heartbeat window.
- [ ] Restricted settings on Android 15 still allow the SMS role after the operator allows the app.
