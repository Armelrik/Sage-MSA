/** @type {import('next').NextConfig} */
const nextConfig = {
  // ffmpeg (extraits audio analysés par Groq) : binaire embarqué dans la fonction de l'administration radio.
  serverExternalPackages: ["ffmpeg-static"],
  outputFileTracingIncludes: { "/admin/radio": ["./node_modules/ffmpeg-static/ffmpeg"], "/admin/radio/[id]": ["./node_modules/ffmpeg-static/ffmpeg"] },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  async redirects() {
    return [{ source: "/btb", destination: "/bdm", permanent: false }, { source: "/btb-mag", destination: "/bdm", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};
export default nextConfig;
