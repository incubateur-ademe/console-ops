"use client";

import { CircleAlert, Info, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { ApiFailure } from "@/lib/api/client";
import { type Plan, type PlanRequest, type WriteApi, writeApiOf } from "@/lib/api/schemas";
import { writeFailureMessage } from "@/lib/labels";
import { preparePlan, runPlan } from "./actions";
import { OperationProgress } from "./operation-progress";
import { settle } from "./settle";

export type OperationForm = {
  fields: (invalid: Set<string>) => React.ReactNode;
  /** `null` cancels the check, `fields` then tells why. */
  build: (data: FormData) => PlanRequest | Promise<PlanRequest | null>;
};

type Props = {
  trigger: string;
  title: string;
  submit: string;
  variant?: "default" | "outline" | "destructive";
  size?: "default" | "sm";
  /** Where closing leads once launched, when the current page may no longer exist. */
  closeHref?: string;
  /** Shown once the operation has succeeded. Escape and outside clicks then no longer close the dialog. */
  outcome?: (operationId: string) => React.ReactNode;
  /** What remains to do or to know once the operation has succeeded. */
  successNote?: string;
  /** Title of a neutral message when the API cannot prepare the operation, for a service not deployed everywhere. */
  unavailable?: string;
  readOnly?: boolean;
  request: PlanRequest | OperationForm;
};

export function OperationDialog({ trigger, variant = "default", size = "default", closeHref, ...flow }: Props) {
  const router = useRouter();
  const launched = useRef(false);
  const onLaunch = useCallback((isLaunched: boolean) => {
    launched.current = isLaunched;
  }, []);

  return (
    <Dialog
      onOpenChange={(open, details) => {
        const isAccidental = details.reason === "escape-key" || details.reason === "outside-press";
        if (!open && launched.current && flow.outcome && isAccidental) {
          details.cancel();
          return;
        }
        // Refreshing earlier could remove the button, and this dialog with it, before the result is read.
        if (!open && launched.current) {
          launched.current = false;
          if (closeHref) router.push(closeHref);
          else router.refresh();
        }
      }}
    >
      <DialogTrigger render={<Button variant={variant} size={size} />}>{trigger}</DialogTrigger>
      <DialogContent>
        <OperationFlow {...flow} destructive={variant === "destructive"} onLaunch={onLaunch} />
      </DialogContent>
    </Dialog>
  );
}

type State =
  | { step: "prepare"; pending: boolean; failure?: ApiFailure }
  | { step: "review"; api: WriteApi; plan: Plan; pending: boolean; failure?: ApiFailure }
  | { step: "follow"; api: WriteApi; operationId: string };

const STALE_PLAN = new Set(["plan_changed", "plan_expired", "plan_used", "no_change", "object_changed", "not_found"]);
const FINAL_REFUSAL = new Set(["no_change", "object_changed", "invalid_params"]);

type FlowProps = Pick<
  Props,
  "title" | "submit" | "request" | "outcome" | "successNote" | "unavailable" | "readOnly"
> & {
  destructive: boolean;
  onLaunch: (isLaunched: boolean) => void;
};

function OperationFlow(props: FlowProps) {
  const { title, submit, request, outcome, successNote, unavailable, readOnly, destructive, onLaunch } = props;
  const form = "build" in request ? request : null;
  const [initialRequest] = useState(form ? null : (request as PlanRequest));
  const [state, setState] = useState<State>({ step: "prepare", pending: !form });
  const lastRequest = useRef<PlanRequest | null>(initialRequest);
  const content = useRef<HTMLDivElement>(null);

  const prepare = useCallback(async (next: PlanRequest) => {
    lastRequest.current = next;
    setState({ step: "prepare", pending: true });
    const result = await settle(preparePlan(next));
    setState(
      result.ok
        ? { step: "review", api: writeApiOf(next.action), plan: result.data, pending: false }
        : { step: "prepare", pending: false, failure: result },
    );
  }, []);

  const submitForm = async ({ build }: OperationForm, data: FormData) => {
    setState({ step: "prepare", pending: true });
    const next = await build(data);
    if (next) await prepare(next);
    else setState({ step: "prepare", pending: false });
  };

  const prepareAgain = () => {
    if (lastRequest.current) prepare(lastRequest.current);
  };

  const launch = async (api: WriteApi, plan: Plan, confirmation: string | null) => {
    setState({ step: "review", api, plan, pending: true });
    onLaunch(true);
    const result = await settle(runPlan(api, { plan_id: plan.id, confirmation }));
    const operationId = result.ok ? result.data.id : result.operationId;
    if (!operationId) onLaunch(false);
    setState(
      operationId
        ? { step: "follow", api, operationId }
        : { step: "review", api, plan, pending: false, failure: result.ok ? undefined : result },
    );
  };

  useEffect(() => {
    if (initialRequest) prepare(initialRequest);
  }, [initialRequest, prepare]);

  const { step } = state;
  useEffect(() => {
    if (step !== "prepare") content.current?.focus();
  }, [step]);

  const failure = state.step === "prepare" ? state.failure : undefined;
  const pending = state.step === "prepare" && state.pending;

  return (
    <>
      <DialogTitle>{title}</DialogTitle>

      {form && (
        <form
          hidden={step !== "prepare"}
          className="flex flex-col gap-4 [&[hidden]]:hidden"
          onSubmit={(event) => {
            event.preventDefault();
            submitForm(form, new FormData(event.currentTarget));
          }}
        >
          {form.fields(new Set(failure?.fields?.map((field) => field.name)))}
          {failure && <PrepareFailure failure={failure} unavailable={unavailable} />}
          <Footer>
            <DialogClose render={<Button variant="outline" />}>Annuler</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />}
              Vérifier
            </Button>
          </Footer>
        </form>
      )}

      <div ref={content} tabIndex={-1} className="flex flex-col gap-4 outline-none empty:hidden">
        {step === "prepare" && !form && pending && (
          <p role="status" className="text-muted-foreground flex items-center gap-2">
            <Spinner />
            Vérification en cours
          </p>
        )}
        {step === "prepare" && !form && failure && (
          <>
            <PrepareFailure failure={failure} unavailable={unavailable} />
            <Footer>
              <DialogClose render={<Button variant="outline" />}>Fermer</DialogClose>
              {!FINAL_REFUSAL.has(failure.code) && <Button onClick={prepareAgain}>Réessayer</Button>}
            </Footer>
          </>
        )}
        {state.step === "review" && (
          <Review
            key={state.plan.id}
            plan={state.plan}
            pending={state.pending}
            failure={state.failure}
            submit={submit}
            readOnly={readOnly}
            destructive={destructive}
            onEdit={form ? () => setState({ step: "prepare", pending: false }) : undefined}
            onPrepareAgain={prepareAgain}
            onLaunch={(confirmation) => launch(state.api, state.plan, confirmation)}
          />
        )}
        {state.step === "follow" && (
          <OperationProgress api={state.api} id={state.operationId} successNote={successNote} outcome={outcome} />
        )}
      </div>
    </>
  );
}

type ReviewProps = {
  plan: Plan;
  pending: boolean;
  failure?: ApiFailure;
  submit: string;
  readOnly?: boolean;
  destructive: boolean;
  onEdit?: () => void;
  onPrepareAgain: () => void;
  onLaunch: (confirmation: string | null) => void;
};

function Review(props: ReviewProps) {
  const { plan, pending, failure, submit, readOnly, destructive, onEdit, onPrepareAgain, onLaunch } = props;
  const [typed, setTyped] = useState("");
  const inputId = useId();
  const isStale = failure !== undefined && STALE_PLAN.has(failure.code);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onLaunch(plan.confirmation === null ? null : typed);
      }}
    >
      <section className="flex flex-col gap-2">
        <h3 className="font-medium">{readOnly ? "Contrôle" : "Changements"}</h3>
        <dl className="divide-y rounded-lg border">
          {plan.changes.map((change) => (
            <div
              key={[change.label, change.before, change.after].join("|")}
              className="grid gap-1 px-3 py-2 sm:grid-cols-[11rem_1fr]"
            >
              <dt className="text-muted-foreground first-letter:uppercase">{change.label}</dt>
              <dd className="min-w-0 wrap-anywhere">
                {change.before !== null && (
                  <p className="whitespace-pre-wrap">
                    <span className="text-muted-foreground">{change.after === null ? "Retiré : " : "Avant : "}</span>
                    {change.before}
                  </p>
                )}
                {change.after !== null && (
                  <p className="whitespace-pre-wrap">
                    {!readOnly && (
                      <span className="text-muted-foreground">{change.before === null ? "Ajouté : " : "Après : "}</span>
                    )}
                    {change.after}
                  </p>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {plan.notes.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {plan.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      {plan.confirmation !== null && !isStale && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={inputId}>
            Recopiez <strong className="font-semibold wrap-anywhere">{plan.confirmation}</strong> pour confirmer
          </label>
          <Input
            id={inputId}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>
      )}

      {failure && (
        <WriteFailure
          failure={failure}
          hint={
            failure.code === "unreachable"
              ? "Recommencez depuis cette fenêtre. L'opération ne sera lancée qu'une fois."
              : undefined
          }
        />
      )}

      <Footer>
        {onEdit ? (
          <Button variant="outline" disabled={pending} onClick={onEdit}>
            Modifier
          </Button>
        ) : (
          <DialogClose render={<Button variant="outline" />}>Annuler</DialogClose>
        )}
        {isStale ? (
          <Button onClick={onPrepareAgain}>Relancer la vérification</Button>
        ) : (
          <Button
            type="submit"
            variant={destructive ? "destructive" : "default"}
            disabled={pending || (plan.confirmation !== null && typed !== plan.confirmation)}
          >
            {pending && <Spinner />}
            {submit}
          </Button>
        )}
      </Footer>
    </form>
  );
}

const NOT_IN_SERVICE = new Set(["upstream_unavailable", "not_in_service"]);

export function PrepareFailure({ failure, unavailable }: { failure: ApiFailure; unavailable?: string }) {
  const message = writeFailureMessage(failure.code);
  const title = failure.code === "no_change" ? message.title : NOT_IN_SERVICE.has(failure.code) && unavailable;
  if (!title) return <WriteFailure failure={failure} />;
  return (
    <Alert role="status">
      <Info />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{failure.detail ?? message.hint}</AlertDescription>
    </Alert>
  );
}

export function WriteFailure({ failure, hint }: { failure: ApiFailure; hint?: string }) {
  const message = writeFailureMessage(failure.code);
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{message.title}</AlertTitle>
      <AlertDescription>
        {failure.fields?.length ? (
          failure.fields.map((field) => (
            <p key={field.name} className="first-letter:uppercase">
              {field.message}
            </p>
          ))
        ) : (
          <p>{hint ?? failure.detail ?? message.hint}</p>
        )}
        {failure.code === "object_changed" && failure.detail && <p>{message.hint}</p>}
        <p className="text-xs break-all">Identifiant : {failure.requestId}</p>
      </AlertDescription>
    </Alert>
  );
}

const Footer = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-wrap justify-end gap-2">{children}</div>
);

export const Spinner = () => <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />;
