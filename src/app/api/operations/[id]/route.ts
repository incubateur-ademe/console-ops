import type { NextRequest } from "next/server";
import { z } from "zod";
import { getOperation } from "@/lib/api";
import { WriteApi } from "@/lib/api/schemas";

/** Polled from the browser: Server Actions run one at a time and would hold back navigation. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/operations/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  const api = WriteApi.safeParse(request.nextUrl.searchParams.get("api"));
  if (!id.success || !api.success) return new Response(null, { status: 404 });
  return Response.json(await getOperation(api.data, id.data), { headers: { "cache-control": "no-store" } });
}
