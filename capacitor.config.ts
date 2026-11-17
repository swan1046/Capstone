import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Must be unique on Apple's side. If Xcode says it is unavailable, change it here
  // and in Xcode (Signing & Capabilities → Bundle Identifier), then run `npm run ios`.
  appId: 'com.faultfinder.bench',
  appName: 'Fault Finder',
  webDir: 'dist',
  ios: {
    contentInset: 'never', // the app handles safe areas itself (viewport-fit=cover)
    backgroundColor: '#f2f2f7',
  },
  plugins: {
    // Route fetch() through iOS networking so the app can call the Consult server
    // on your Mac over plain http on the local Wi-Fi without browser CORS/mixed-content blocks.
    CapacitorHttp: { enabled: true },
  },
};

export default config;
