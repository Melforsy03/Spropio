import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Fotos de demostración. En producción las imágenes se sirven desde Cloudinary.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
};

export default nextConfig;
