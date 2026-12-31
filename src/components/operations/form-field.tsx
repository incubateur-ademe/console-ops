import { useId } from "react";
import { Input } from "@/components/ui/input";

type Props = {
  name: string;
  label: string;
  hint?: string;
  invalid: boolean;
  defaultValue?: string;
  maxLength?: number;
  options?: string[];
};

export function FormField({ name, label, hint, invalid, defaultValue, maxLength = 128, options }: Props) {
  const id = useId();
  const control = {
    id,
    name,
    defaultValue,
    required: true,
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
          {options.map((option) => (
            <option key={option} className="bg-popover">
              {option}
            </option>
          ))}
        </select>
      ) : (
        <Input {...control} maxLength={maxLength} autoComplete="off" autoCapitalize="none" spellCheck={false} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}
