import { CopyButton } from "@/components/copy-button";
import { Field, Fields, Section } from "@/components/page";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { WafAppCheck } from "@/lib/api/schemas";

export function CheckVerdict({ check: { valid, messages } }: { check: WafAppCheck }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Résultat</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div>
          <StatusBadge {...(valid ? { label: "Valide", tone: "ok" } : { label: "À corriger", tone: "error" })} />
        </div>
        {messages.length > 0 && (
          <ul className="flex list-disc flex-col gap-1 pl-5 wrap-anywhere">
            {messages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function CheckOutput({ check }: { check: WafAppCheck }) {
  const { block, inventory_url, env_suffix, files, vms, dns, next_steps, changelog } = check;
  return (
    <>
      {block !== null && (
        <Section title="Inventaire des WAF">
          <p className="text-sm">
            Collez ce bloc dans la PR d&apos;ajout du WAF.
            {!next_steps?.length && " Une fois la PR fusionnée, créez le WAF depuis sa page."}
          </p>
          <Code text={block} />
          <div className="flex flex-wrap items-center gap-4">
            <CopyButton label="Copier le bloc" getText={() => block} />
            {inventory_url && (
              <a href={inventory_url} className="text-sm underline underline-offset-4">
                Modifier l&apos;inventaire sur GitHub
              </a>
            )}
          </div>
        </Section>
      )}
      {!!files?.length && (
        <Section title="Dépôt de l'app">
          <p className="text-sm">Ajoutez ces fichiers au dépôt de l&apos;app.</p>
          {files.map(({ path, content }) => (
            <Snippet key={path} path={path} text={content} copyLabel="Copier le fichier" />
          ))}
        </Section>
      )}
      {(!!vms?.length || env_suffix) && (
        <Section title="Ressources Coolify">
          {env_suffix && (
            <Fields>
              <Field name="Suffixe des variables">{env_suffix}</Field>
            </Fields>
          )}
          {!!vms?.length && (
            <ResponsiveTable columns={["VM", "IP", "Ressource"]}>
              {vms.map((vm) => (
                <ResponsiveRow key={vm.name}>
                  <ResponsiveCell label="VM">{vm.name}</ResponsiveCell>
                  <ResponsiveCell label="IP">{vm.ip}</ResponsiveCell>
                  <ResponsiveCell label="Ressource" className="wrap-anywhere">
                    {vm.resource}
                  </ResponsiveCell>
                </ResponsiveRow>
              ))}
            </ResponsiveTable>
          )}
        </Section>
      )}
      {!!dns?.length && (
        <Section title="DNS à poser">
          <ResponsiveTable columns={["Domaine", "Type", "Valeur", "Cloudflare"]}>
            {dns.map((record) => (
              <ResponsiveRow key={`${record.host} ${record.type}`} className="align-top">
                <ResponsiveCell label="Domaine" className="wrap-anywhere">
                  {record.host}
                </ResponsiveCell>
                <ResponsiveCell label="Type">{record.type}</ResponsiveCell>
                <ResponsiveCell label="Valeur" className="wrap-anywhere whitespace-normal">
                  {record.value}
                </ResponsiveCell>
                <ResponsiveCell label="Cloudflare" className="whitespace-normal">
                  {record.cloudflare}
                </ResponsiveCell>
              </ResponsiveRow>
            ))}
          </ResponsiveTable>
        </Section>
      )}
      {!!next_steps?.length && (
        <Section title="Étapes suivantes">
          <ol className="flex max-w-3xl list-decimal flex-col gap-2 pl-5 text-sm wrap-anywhere">
            {next_steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Section>
      )}
      {!!changelog?.length && (
        <Section title="Changelog du dépôt infra">
          <p className="text-sm">Ajoutez chaque entrée au fichier indiqué.</p>
          {changelog.map(({ path, text }) => (
            <Snippet key={path} path={path} text={text} copyLabel="Copier l'entrée" />
          ))}
        </Section>
      )}
    </>
  );
}

function Snippet({ path, text, copyLabel }: { path: string; text: string; copyLabel: string }) {
  return (
    <details className="rounded-lg border">
      <summary className="focus-visible:ring-ring/50 cursor-pointer rounded-lg px-3 py-2 font-mono text-xs outline-none wrap-anywhere focus-visible:ring-3">
        {path}
      </summary>
      <div className="flex flex-col gap-3 p-3 pt-1">
        <Code text={text} />
        <div>
          <CopyButton label={copyLabel} getText={() => text} />
        </div>
      </div>
    </details>
  );
}

function Code({ text }: { text: string }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable block must be reachable from the keyboard.
    <pre tabIndex={0} className="bg-muted max-h-96 overflow-auto rounded-lg p-3 text-xs">
      <code>{text}</code>
    </pre>
  );
}
