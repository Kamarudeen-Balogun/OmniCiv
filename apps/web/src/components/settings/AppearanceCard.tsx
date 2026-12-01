"use client";

import { Icon } from "@/components/ui/Icon";
import { useTheme, type ThemePreference } from "@/lib/use-theme";

export function AppearanceCard() {
  const { preference, setPreference } = useTheme();
  const choices: { value: ThemePreference; label: string }[] = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
    { value: "system", label: "Use device setting" },
  ];
  return (
    <details className="card group">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="text-sm font-semibold">Appearance</h2>
        <Icon name="chevron-down" size={16} className="text-faint transition-transform group-open:rotate-180" />
      </summary>
      <fieldset className="border-t border-border p-4">
        <legend className="sr-only">Color theme</legend>
        <div className="flex flex-wrap gap-2">
          {choices.map((choice) => (
            <label key={choice.value} className="cursor-pointer">
              <input
                type="radio"
                name="color-theme"
                value={choice.value}
                checked={preference === choice.value}
                onChange={() => setPreference(choice.value)}
                className="peer sr-only"
              />
              <span className="inline-flex min-h-10 items-center rounded-md border border-border px-3 text-sm peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:text-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
                {choice.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </details>
  );
}
