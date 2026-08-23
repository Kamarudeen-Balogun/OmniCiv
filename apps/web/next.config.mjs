/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // PWA / offline support (Pillar 9) is added later via a service worker.
  // Keep the app talking only to /api/* — no engineering math on the client
  // except the offline Pyodide core-calc path behind FEATURE_OFFLINE_PYODIDE.
  experimental: {
    typedRoutes: true,
  },
};

export default nextConfig;
