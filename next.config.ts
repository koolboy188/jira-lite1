import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Allow cross-origin requests from local network IPs during development
  // This fixes the warning about cross-origin requests from 192.168.x.x
  // Note: This only applies in development mode
  allowedDevOrigins: [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://192.168.2.29:3000",
    // Add other local network IPs if needed, e.g.:
    // "http://192.168.1.100:3000",
  ],
};

export default nextConfig;
