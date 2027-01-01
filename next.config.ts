import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  // The development server prints Server Action arguments, and a pasted log line can hold a secret.
  logging: { serverFunctions: false },
  // Alert messages link to /app/<name>.
  redirects: async () => [{ source: "/app/:name", destination: "/apps/:name", permanent: false }],
  rewrites: async () => [
    { source: "/:file(llms\\.txt|llms-full\\.txt)", destination: "/api/docs-markdown/:file" },
    { source: "/docs/:page([^/]+\\.md)", destination: "/api/docs-markdown/docs/:page" },
  ],
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
};

export default createMDX()(config);
