# Running Fault Finder on your iPhone

The iOS app is a Capacitor wrapper around the same web app. Diagnosis, Fleet, Guide and the
bench workflow run entirely on the phone. **Consult** (the AI chat) calls the server on your Mac
over Wi‑Fi, so the Gemini key never leaves the Mac.

## One-time setup

1. Install dependencies (the project needs the legacy peer-deps flag):
   ```bash
   npm install --legacy-peer-deps
   ```
2. On the iPhone: **Settings → Privacy & Security → Developer Mode → On** (the phone restarts).

## Every time you want a fresh build on the phone

1. Start the server on the Mac (leave this terminal open):
   ```bash
   npm run dev
   ```
2. In a second terminal, build the web app and copy it into the Xcode project.
   This also bakes in your Mac's current Wi‑Fi address for Consult:
   ```bash
   npm run ios
   ```
3. Open the project in Xcode:
   ```bash
   npm run ios:open
   ```
4. In Xcode, first time only:
   - Click **App** in the left sidebar → **Signing & Capabilities** tab.
   - **Team:** choose your Apple ID (Add an Account… if it is not listed). A free Personal Team works.
   - If Xcode says the **Bundle Identifier** `com.faultfinder.bench` is unavailable, change it to
     something unique (for example `com.yourname.faultfinder`) and use the same value as `appId`
     in `capacitor.config.ts`.
5. Plug the iPhone into the Mac, unlock it and tap **Trust** if asked.
6. Pick your iPhone in the device menu at the top of Xcode and press **Run** (⌘R).
7. The first launch may be blocked as an untrusted developer. On the iPhone open
   **Settings → General → VPN & Device Management**, tap your Apple ID, tap **Trust**, then open the app.
8. When the app asks to find devices on your local network, tap **Allow** (Consult needs it).

## Good to know

| Topic | Detail |
|---|---|
| Same Wi‑Fi | Consult only works while the iPhone and Mac are on the same Wi‑Fi and `npm run dev` is running. Everything else works offline. |
| Wi‑Fi address changed | If the Mac gets a new IP (different network, router restart), run `npm run ios` again and re-run from Xcode. |
| Free Apple ID | Apps signed with a free Personal Team stop opening after 7 days. Re-run from Xcode to reinstall. |
| USB-C | The pump connection is still simulated. A real link needs a native plugin (iOS ExternalAccessory / USB serial). |
| Google sign-in | Not available in the iPhone app yet (Google blocks its web sign-in inside apps). History and Save to History show a note instead. Enabling it requires registering an iOS app in the Firebase console and adding the `@capacitor-firebase/authentication` plugin. |
| Code changes | After editing anything in `src/`, run `npm run ios` and press Run in Xcode again. |
