import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Autorise les gros corps de requête (upload d'images volumineuses)
      bodySizeLimit: "150mb",
    },
  },
};

export default nextConfig;
