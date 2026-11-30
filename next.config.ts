import type { NextConfig } from "next";

/**
 * Next.js-Konfiguration (ADR-09).
 * Native Module laufen nur auf dem Server und werden nicht gebündelt.
 */
const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3", "@napi-rs/keyring", "unpdf", "jszip"],
  poweredByHeader: false,
  devIndicators: false,
};

export default nextConfig;
