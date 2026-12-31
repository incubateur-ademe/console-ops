import { docsMarkdown } from "@/lib/docs";

export async function GET(_request: Request, { params }: RouteContext<"/api/docs-markdown/[...path]">) {
  const { path } = await params;
  return (await docsMarkdown.serve(`/${path.join("/")}`)) ?? new Response("Page introuvable", { status: 404 });
}
