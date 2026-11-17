import { Capacitor } from '@capacitor/core';

/** True when running inside the native iPhone/iPad app rather than a browser. */
export const isNativeApp = Capacitor.isNativePlatform();

/**
 * Where the Consult server lives. In the browser it is the same origin ("").
 * In the iPhone app it is the Mac running `npm run dev`, baked in at build time
 * by `npm run ios` (VITE_API_BASE=http://<your Mac's Wi-Fi IP>:3000).
 */
export const API_BASE: string = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') ?? '';

export const apiUrl = (path: string) => `${API_BASE}${path}`;
