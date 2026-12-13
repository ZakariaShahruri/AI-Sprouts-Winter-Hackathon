"use client";

import { useId } from "react";

import { copy } from "@/lib/copy";
import type { BudgetInputProps } from "@/lib/props";

import { parseBudget } from "./budgetValue";
import { FieldError } from "./FieldError";
import { BLANK_INPUT, CAPTION } from "./fieldStyles";

/** Whole dollars, clamped to the schema limits as you type. */
export function BudgetInput({
  value,
  disabled = false,
  error,
  onChange,
}: BudgetInputProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <div className="grid">
      <div className="flex items-baseline gap-1">
        <span aria-hidden="true" className="font-display text-lede text-ink">
          $
        </span>
        <input
          id={id}
          name="budget"
          inputMode="numeric"
          autoComplete="off"
          value={value ?? ""}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${hintId} ${errorId}`}
          onChange={(event) => onChange(parseBudget(event.target.value))}
          className={`${BLANK_INPUT} numerals max-w-40`}
        />
      </div>
      <p className={CAPTION}>
        <label htmlFor={id}>{copy.form.labels.budget}</label>.{" "}
        <span id={hintId}>{copy.form.hints.budget}</span>
      </p>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
