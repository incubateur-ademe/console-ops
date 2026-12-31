import { z } from "zod";
import { getOperation } from "@/lib/api";

/** Polled from the browser: Server Actions run one at a time and would hold back navigation. */
export async function GET(_request: Request, { params }: RouteContext<"/api/operations/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new Response(null, { status: 404 });
  return Response.json(await getOperation(id.data), { headers: { "cache-control": "no-store" } });
}
