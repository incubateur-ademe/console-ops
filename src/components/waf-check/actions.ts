"use server";

import { checkWafApp } from "@/lib/api";
import type { ApiResult } from "@/lib/api/client";
import { type WafAppCheck, WafAppRequest } from "@/lib/api/schemas";

export async function submitWafApp(request: WafAppRequest): Promise<ApiResult<WafAppCheck>> {
  const parsed = WafAppRequest.safeParse(request);
  if (!parsed.success) return { ok: false, code: "invalid_params", requestId: "aucun" };
  return checkWafApp(parsed.data);
}
