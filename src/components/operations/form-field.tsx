import { useId } from "react";
import { Input } from "@/components/ui/input";

type Props = {
  name: string;
  label: string;
  hint?: string;
  invalid: boolean;
  defaultValue?: string;
  maxLength?: number;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  type?: "text" | "number" | "email" | "url";
  min?: number;
  max?: number;
  step?: number;
  pattern?: string;
  /** Turns the field into a text area of this height. */
  rows?: number;
  options?: (string | { value: string; label: string })[];
  onValueChange?: (value: string) => void;
};

export function FormField(props: Props) {
  const { name, label, hint, invalid, defaultValue, maxLength = 128, placeholder } = props;
  const { options, onValueChange, rows, pattern, min, max, step, type = "text", required = true, disabled } = props;
  const id = useId();
  const control = {
    id,
    name,
    defaultValue: defaultValue ?? (placeholder && options ? "" : undefined),
    required,
    disabled,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      onValueChange?.(event.target.value),
    "aria-describedby": hint && `${id}-hint`,
    "aria-invalid": invalid || undefined,
  };
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {options ? (
        <select
          {...control}
          className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 h-8 rounded-lg border bg-transparent px-2 outline-none focus-visible:ring-3"
        >
          {placeholder && (
            <option value="" disabled className="bg-popover">
              {placeholder}
            </option>
          )}
          {options.map((option) => {
            const { value, label } = typeof option === "string" ? { value: option, label: option } : option;
            return (
              <option key={value} value={value} className="bg-popover">
                {label}
              </option>
            );
          })}
        </select>
      ) : rows ? (
        <textarea
          {...control}
          rows={rows}
          maxLength={maxLength}
          spellCheck={false}
          className="border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 rounded-lg border bg-transparent px-2.5 py-1.5 text-base outline-none focus-visible:ring-3 aria-invalid:ring-3 md:text-sm"
        />
      ) : (
        <Input
          {...control}
          type={type}
          min={min}
          max={max}
          step={type === "number" ? (step ?? "any") : undefined}
          pattern={pattern}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}

type CheckboxesProps = {
  name: string;
  label: string;
  hint?: string;
  options: { value: string; label: string; checked: boolean }[];
};

export function CheckboxesField({ name, label, hint, options }: CheckboxesProps) {
  const id = useId();
  return (
    <fieldset className="flex flex-col gap-1.5" aria-describedby={hint && `${id}-hint`}>
      <legend className="mb-1.5 font-medium">{label}</legend>
      {options.map((option) => (
        <label key={option.value} className="flex items-start gap-2">
          <input
            type="checkbox"
            name={name}
            value={option.value}
            defaultChecked={option.checked}
            className="accent-primary mt-0.5 size-4 shrink-0"
          />
          <span className="min-w-0 wrap-anywhere">{option.label}</span>
        </label>
      ))}
      {hint && (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      )}
    </fieldset>
  );
}
