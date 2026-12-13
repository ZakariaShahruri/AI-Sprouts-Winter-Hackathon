"use client";

import {
  useId,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
  type ReactNode,
} from "react";

import { copy } from "@/lib/copy";
import type { RecipientFormProps } from "@/lib/props";
import { AGE_GROUPS, NAME_MAX, VIBE_MAX } from "@/lib/schemas";

import { BudgetInput } from "./BudgetInput";
import { FieldError } from "./FieldError";
import { BLANK_INPUT, CAPTION } from "./fieldStyles";
import { InterestChips } from "./InterestChips";
import { petitionCopy } from "./petitionCopy";
import {
  RECIPIENT_FIELDS,
  draftFrom,
  firstInvalidField,
  validateRecipient,
  type RecipientDraft,
  type RecipientField,
} from "./recipientValidation";

/** Moves focus to the first control inside a field's wrapper. */
function focusField(form: HTMLFormElement | null, field: RecipientField) {
  form
    ?.querySelector<HTMLElement>(`[data-field="${field}"] input:not(:disabled)`)
    ?.focus();
}

function Clause({ children }: { children: ReactNode }) {
  return <p className="text-body text-ink">{children}</p>;
}

/**
 * The petition: a sentence on ledger paper with blanks to fill in. Errors show
 * on blur and on submit. To load a different recipient, remount it with a new
 * key.
 */
export function RecipientForm({
  initialRecipient,
  disabled = false,
  onSubmit,
}: RecipientFormProps) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<RecipientDraft>(() =>
    draftFrom(initialRecipient),
  );
  // A prefilled petition shows its problems straight away.
  const [touched, setTouched] = useState<ReadonlySet<RecipientField>>(
    () => new Set(initialRecipient ? RECIPIENT_FIELDS : []),
  );
  const [submitted, setSubmitted] = useState(false);

  const { recipient, errors } = validateRecipient(draft);
  const errorFor = (field: RecipientField) =>
    submitted || touched.has(field) ? errors[field] : undefined;

  function update(patch: Partial<RecipientDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  /** Marks a field touched once focus leaves everything inside it. */
  function touchOnLeave(field: RecipientField) {
    return (event: FocusEvent<HTMLElement>) => {
      if (event.currentTarget.contains(event.relatedTarget)) return;
      setTouched((current) => new Set(current).add(field));
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    setSubmitted(true);
    if (recipient) {
      onSubmit(recipient);
      return;
    }
    const field = firstInvalidField(errors);
    if (field) focusField(formRef.current, field);
  }

  const nameId = `${id}-name`;
  const vibeId = `${id}-vibe`;
  const ageError = errorFor("ageGroup");

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      aria-busy={disabled || undefined}
      className="surface-ledger min-w-0"
    >
      <fieldset disabled={disabled} className="grid min-w-0">
        <p className="caps text-margin">{petitionCopy.formHead}</p>

        <div data-field="name" onBlur={touchOnLeave("name")} className="grid">
          <Clause>{petitionCopy.clauses.name}</Clause>
          <input
            id={nameId}
            name="name"
            autoComplete="off"
            maxLength={NAME_MAX}
            placeholder={copy.form.placeholders.name}
            value={draft.name}
            aria-invalid={errorFor("name") ? true : undefined}
            aria-describedby={`${nameId}-error`}
            onChange={(event) => update({ name: event.target.value })}
            className={BLANK_INPUT}
          />
          <label htmlFor={nameId} className={CAPTION}>
            {copy.form.labels.name}
          </label>
          <FieldError id={`${nameId}-error`} message={errorFor("name")} />
        </div>

        <fieldset
          data-field="ageGroup"
          onBlur={touchOnLeave("ageGroup")}
          aria-describedby={`${id}-age-error`}
          className="grid min-w-0"
        >
          <legend className="text-body text-ink">
            {petitionCopy.clauses.ageGroup}
          </legend>
          <div className="flex flex-wrap gap-3 pt-1">
            {AGE_GROUPS.map((group) => (
              <label
                key={group}
                className="flex cursor-pointer items-center gap-2 border-2 border-ink bg-surface-paper px-3 text-body text-ink has-checked:bg-ink has-checked:text-surface-paper has-disabled:cursor-not-allowed"
              >
                <input
                  type="radio"
                  name={`${id}-age`}
                  value={group}
                  checked={draft.ageGroup === group}
                  onChange={() => update({ ageGroup: group })}
                  className="size-4 accent-ink"
                />
                {copy.form.ageGroups[group]}
              </label>
            ))}
          </div>
          <FieldError id={`${id}-age-error`} message={ageError} />
        </fieldset>

        <div
          data-field="interests"
          onBlur={touchOnLeave("interests")}
          className="grid"
        >
          <Clause>{petitionCopy.clauses.interests}</Clause>
          <InterestChips
            interests={draft.interests}
            disabled={disabled}
            error={errorFor("interests")}
            onChange={(interests) => update({ interests })}
          />
        </div>

        <div
          data-field="budget"
          onBlur={touchOnLeave("budget")}
          className="grid"
        >
          <Clause>{petitionCopy.clauses.budget}</Clause>
          <BudgetInput
            value={draft.budget}
            disabled={disabled}
            error={errorFor("budget")}
            onChange={(budget) => update({ budget })}
          />
        </div>

        <div data-field="vibe" onBlur={touchOnLeave("vibe")} className="grid">
          <Clause>{petitionCopy.clauses.vibe}</Clause>
          <input
            id={vibeId}
            name="vibe"
            autoComplete="off"
            maxLength={VIBE_MAX}
            placeholder={copy.form.placeholders.vibe}
            value={draft.vibe}
            aria-invalid={errorFor("vibe") ? true : undefined}
            aria-describedby={`${vibeId}-error`}
            onChange={(event) => update({ vibe: event.target.value })}
            className={BLANK_INPUT}
          />
          <p className={CAPTION}>
            <label htmlFor={vibeId}>{copy.form.labels.vibe}</label>.{" "}
            {copy.form.hints.optional}
          </p>
          <FieldError id={`${vibeId}-error`} message={errorFor("vibe")} />
        </div>

        <button
          type="submit"
          className="nameplate cursor-pointer justify-self-start px-6 py-2 hover:bg-brass-bright disabled:cursor-not-allowed disabled:bg-none disabled:shadow-none"
        >
          {petitionCopy.submit}
        </button>
      </fieldset>
    </form>
  );
}
