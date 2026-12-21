"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

/**
 * A row of buttons where one is picked. Tab enters the row at the current
 * choice and the arrow keys move it, as screen-reader and keyboard users
 * expect from a radio group.
 */
export function RadioToggle<T extends string>({
  value,
  onValueChange,
  ...props
}: {
  value: T;
  onValueChange: (value: T) => void;
  className?: string;
  children: React.ReactNode;
} & ({ "aria-label": string } | { "aria-labelledby": string })) {
  return <RadioGroup value={value} onValueChange={(v) => onValueChange(v as T)} {...props} />;
}

export function RadioToggleItem({
  value,
  ...props
}: {
  value: string;
  className?: string;
  title?: string;
  "aria-label"?: string;
  children: React.ReactNode;
}) {
  return <Radio.Root value={value} nativeButton render={<button type="button" />} {...props} />;
}
