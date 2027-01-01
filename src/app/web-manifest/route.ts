export const dynamic = "force-static";

export function GET() {
  return Response.json(
    { name: "Console OPS", short_name: "Console OPS", lang: "fr", start_url: "/", scope: "/", display: "standalone" },
    { headers: { "content-type": "application/manifest+json" } },
  );
}
