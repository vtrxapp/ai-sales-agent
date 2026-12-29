import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Seconds a page you've already opened (dynamic) or that was loaded ahead
    // of the tap (static) is reused, so going back to it is instant. Saving
    // anything, pulling to refresh, or a new notification clears it early.
    staleTimes: { dynamic: 180, static: 300 },
  },
};

export default nextConfig;
