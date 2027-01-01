export const dynamic = "force-static";

export function GET() {
  return Response.json(
    {
      name: "Console OPS",
      short_name: "Console OPS",
      lang: "fr",
      start_url: "/",
      scope: "/",
      display: "standalone",
      icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
    },
    { headers: { "content-type": "application/manifest+json" } },
  );
}
