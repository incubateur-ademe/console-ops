"use server";

import { checkLogLine } from "@/lib/api";
import { LogLine } from "@/lib/api/schemas";

export async function submitLogLine(line: string) {
  return checkLogLine(LogLine.parse(line));
}
