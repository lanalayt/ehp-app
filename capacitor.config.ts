import type { CapacitorConfig } from '@capacitor/cli';

// This app uses Server Components, Server Actions, and cookie-based auth
// (Supabase), so it can't be statically exported into the native bundle.
// Instead the native shell just loads the live site in its WebView — same
// pattern as a browser, but full-screen with no address bar. webDir is a
// placeholder Capacitor requires even though nothing in it is actually used.
const config: CapacitorConfig = {
  appId: 'com.engineeringhighperformance.app',
  appName: 'Engineering High Performance',
  webDir: 'public',
  server: {
    // TODO: replace with the real production URL before building.
    url: 'https://REPLACE-WITH-YOUR-PRODUCTION-DOMAIN',
    cleartext: false,
  },
};

export default config;
