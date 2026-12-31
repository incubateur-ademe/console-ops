"use server";

import { createPlan, startOperation } from "@/lib/api";
import { OperationRequest, PlanRequest } from "@/lib/api/schemas";

export async function preparePlan(request: PlanRequest) {
  return createPlan(PlanRequest.parse(request));
}

export async function runPlan(request: OperationRequest) {
  return startOperation(OperationRequest.parse(request));
}
