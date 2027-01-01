"use client";

import { OperationDialog } from "./operation-dialog";

export function RollbackButton({ commit, action }: { commit: string; action: string }) {
  return (
    <OperationDialog
      trigger="Revenir en arrière"
      title={`Revenir en arrière : ${action}`}
      submit="Revenir en arrière"
      variant="outline"
      size="sm"
      request={{ action: "config.rollback", startup: null, target: commit }}
    />
  );
}
