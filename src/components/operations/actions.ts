"use server";

import { z } from "zod";
import { createPlan, getScalingoApps, revealCredential, startOperation } from "@/lib/api";
import { OperationRequest, PlanRequest, ScalingoRegion } from "@/lib/api/schemas";

export async function listScalingoApps(region: ScalingoRegion) {
  const apps = await getScalingoApps(ScalingoRegion.parse(region));
  return apps.ok ? { ok: true as const, data: apps.data.items } : apps;
}

export async function preparePlan(request: PlanRequest) {
  return createPlan(PlanRequest.parse(request));
}

export async function runPlan(request: OperationRequest) {
  return startOperation(OperationRequest.parse(request));
}

export async function readCredential(operationId: string) {
  return revealCredential(z.uuid().parse(operationId));
}
