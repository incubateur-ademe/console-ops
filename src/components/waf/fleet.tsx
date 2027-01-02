import { CircleAlert } from "lucide-react";
import { Field, Fields, Section } from "@/components/page";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { TextList } from "@/components/waf/sections";
import type { Fleet } from "@/lib/api/schemas";
import { fleetTaskLabel, formatDate, formatNumber, wafBaseLabel } from "@/lib/labels";

export function FleetSections({ fleet }: { fleet: Fleet }) {
  const { stages, repos_read_at, tasks, vms, other_gaps, errors } = fleet;
  return (
    <>
      {errors.length > 0 && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Relevé incomplet</AlertTitle>
          <AlertDescription>
            <TextList texts={errors} />
          </AlertDescription>
        </Alert>
      )}
      <Section title="Contrôles du parc">
        <Fields>
          <Field name="Environnements">{stages.join(", ") || "Aucun"}</Field>
          <Field name="Lecture des dépôts">{repos_read_at ? formatDate(repos_read_at) : "Jamais"}</Field>
          {other_gaps.length > 0 && (
            <Field name="Écarts hors app">
              <TextList texts={other_gaps} />
            </Field>
          )}
        </Fields>
        {tasks.length > 0 && (
          <ResponsiveTable columns={["Contrôle", "Dernier passage", "Écarts", "Erreur"]}>
            {tasks.map((task) => (
              <ResponsiveRow key={task.name} className="align-top">
                <ResponsiveCell label="Contrôle">{fleetTaskLabel(task.name)}</ResponsiveCell>
                <ResponsiveCell label="Dernier passage">
                  {task.checked_at ? formatDate(task.checked_at) : "Jamais"}
                </ResponsiveCell>
                <ResponsiveCell label="Écarts">{taskGaps(task)}</ResponsiveCell>
                <ResponsiveCell label="Erreur" className="wrap-anywhere whitespace-normal">
                  {task.error ? <span className="text-destructive-text">{task.error}</span> : "Aucune"}
                </ResponsiveCell>
              </ResponsiveRow>
            ))}
          </ResponsiveTable>
        )}
      </Section>
      {vms.length > 0 && (
        <Section title="VM">
          <ResponsiveTable columns={["VM", "IP", "Version", "Répartiteur", "Ressources", "Écarts"]}>
            {vms.map((vm) => (
              <ResponsiveRow key={vm.name} className="align-top">
                <ResponsiveCell label="VM">
                  <p className="font-medium">{vm.name}</p>
                  <p className="text-muted-foreground text-xs">{vm.stage}</p>
                </ResponsiveCell>
                <ResponsiveCell label="IP">{vm.ip}</ResponsiveCell>
                <ResponsiveCell label="Version" className="wrap-anywhere whitespace-normal">
                  {wafBaseLabel(vm.base)}
                </ResponsiveCell>
                <ResponsiveCell label="Répartiteur" className="wrap-anywhere whitespace-normal">
                  {vm.load_balancer || "Aucun"}
                </ResponsiveCell>
                <ResponsiveCell label="Ressources">{formatNumber(vm.resources)}</ResponsiveCell>
                <ResponsiveCell label="Écarts" className="whitespace-normal">
                  {vm.gaps.length === 0 ? "Aucun" : <TextList texts={vm.gaps} />}
                </ResponsiveCell>
              </ResponsiveRow>
            ))}
          </ResponsiveTable>
        </Section>
      )}
    </>
  );
}

function taskGaps({ checked_at, gaps, error }: Fleet["tasks"][number]): string {
  if (gaps > 0) return formatNumber(gaps);
  return !checked_at || error ? "Inconnu" : "Aucun";
}
