"use client";

import { useState } from "react";

import { PresetChips } from "@/components/workshop/PresetChips";
import { RecipientForm } from "@/components/workshop/RecipientForm";
import { PRESETS, getPreset, type Preset } from "@/lib/presets";
import type { Recipient } from "@/lib/schemas";

// Lab only: wires the petition components to local state and echoes what
// they hand back, so the states can be seen and tested.

function PayloadEcho({ payload }: { payload?: Recipient }) {
  return (
    <div className="grid content-start gap-2">
      <p className="caps text-brass-bright">Submitted payload</p>
      <pre
        aria-live="polite"
        data-payload
        className="overflow-x-auto bg-surface-paper p-4 text-body whitespace-pre-wrap text-ink shadow-lamp-sm"
      >
        {payload ? JSON.stringify(payload, null, 2) : "Nothing filed yet."}
      </pre>
    </div>
  );
}

const PAIR = "grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]";

export function FormDemo({
  initialRecipient,
  disabled,
}: {
  initialRecipient?: Recipient;
  disabled?: boolean;
}) {
  const [payload, setPayload] = useState<Recipient>();
  return (
    <div className={PAIR}>
      <RecipientForm
        initialRecipient={initialRecipient}
        disabled={disabled}
        onSubmit={setPayload}
      />
      {disabled ? (
        <PresetChips presets={PRESETS} disabled onPick={() => {}} />
      ) : (
        <PayloadEcho payload={payload} />
      )}
    </div>
  );
}

export function PresetDemo() {
  const [picked, setPicked] = useState<Preset>(getPreset("theo"));
  const [payload, setPayload] = useState<Recipient>();
  return (
    <div className="grid gap-8">
      <div className={PAIR}>
        <RecipientForm
          key={picked.id}
          initialRecipient={picked.recipient}
          onSubmit={setPayload}
        />
        <PresetChips
          presets={PRESETS}
          onPick={(preset) => {
            setPicked(preset);
            setPayload(undefined);
          }}
        />
      </div>
      <PayloadEcho payload={payload} />
    </div>
  );
}
