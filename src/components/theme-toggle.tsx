"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { readTheme, saveTheme, subscribeToTheme, THEMES } from "@/lib/theme";

const OPTIONS = {
  system: { label: "Système", Icon: Monitor },
  light: { label: "Clair", Icon: Sun },
  dark: { label: "Sombre", Icon: Moon },
};

export function ThemeToggle() {
  const current = useSyncExternalStore(subscribeToTheme, readTheme, () => "system");
  return (
    <fieldset className="bg-muted grid grid-cols-3 rounded-lg p-1">
      <legend className="sr-only">Thème</legend>
      {THEMES.map((theme) => {
        const { label, Icon } = OPTIONS[theme];
        return (
          <label
            key={theme}
            className="text-muted-foreground has-checked:bg-background has-checked:text-foreground has-focus-visible:ring-ring relative flex cursor-pointer flex-col items-center gap-1 rounded-md px-1 py-1.5 text-xs has-checked:shadow-sm has-focus-visible:ring-2"
          >
            <input
              type="radio"
              name="theme"
              value={theme}
              checked={current === theme}
              onChange={() => saveTheme(theme)}
              className="sr-only"
            />
            <Icon aria-hidden className="size-4" />
            {label}
          </label>
        );
      })}
    </fieldset>
  );
}
