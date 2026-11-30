/** Chip — compact semantic badge. Verified/assumption/citation are the
 *  product's trust vocabulary (docs/UI_DESIGN.md §8.3). Pure/SSR-safe. */
import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export type Variant = "verified" | "assumption" | "citation" | "info" | "danger" | "neutral";

const CLASS: Record<Variant, string> = {
  verified: "chip chip-verified",
  assumption: "chip chip-assumption",
  citation: "chip chip-citation",
  info: "chip chip-info",
  danger: "chip chip-danger",
  neutral: "chip chip-neutral",
};

export function Chip({
  variant = "neutral",
  icon,
  children,
}: {
  variant?: Variant;
  icon?: IconName;
  children: ReactNode;
}) {
  return (
    <span className={CLASS[variant]}>
      {icon ? <Icon name={icon} size={13} className="shrink-0" /> : null}
      {/* The label ellipsizes inside the chip (with .chip's max-width: 100%)
          so a long label can never push the chip off the screen. */}
      <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">{children}</span>
    </span>
  );
}
