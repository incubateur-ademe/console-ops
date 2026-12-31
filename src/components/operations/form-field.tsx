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
  options?: (string | { value: string; label: string })[];
  /** Known values offered while typing. Any other value stays allowed. */
  suggestions?: string[];
  onValueChange?: (value: string) => void;
};

export function FormField(props: Props) {
  const { name, label, hint, invalid, defaultValue, maxLength = 128, placeholder } = props;
  const { options, suggestions, onValueChange } = props;
  const id = useId();
  const control = {
    id,
    name,
    defaultValue: defaultValue ?? (placeholder && options ? "" : undefined),
    required: true,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onValueChange?.(event.target.value),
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
      ) : (
        <Input
          {...control}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          list={suggestions?.length ? `${id}-list` : undefined}
        />
      )}
      {suggestions && suggestions.length > 0 && (
        <datalist id={`${id}-list`}>
          {suggestions.map((value) => (
            <option key={value} value={value} />
          ))}
        </datalist>
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}
