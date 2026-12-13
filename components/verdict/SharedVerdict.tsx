"use client";

import { useEffect, useState } from "react";

import { SantaReveal } from "@/components/verdict/SantaReveal";
import { copy } from "@/lib/copy";
import { flags } from "@/lib/flags";
import { decodeShare, revealPropsFromShare } from "@/lib/share";
import type { SantaRevealProps } from "@/lib/props";

const BUTTON =
  "nameplate cursor-pointer justify-self-start px-6 py-2 hover:bg-brass-bright";

type Loaded =
  { kind: "none" } | { kind: "bad" } | { kind: "ok"; props: SantaRevealProps };

async function readHash(): Promise<Loaded> {
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash || hash.startsWith("/")) return { kind: "none" };
  const payload = await decodeShare(hash);
  return payload
    ? { kind: "ok", props: revealPropsFromShare(payload) }
    : { kind: "bad" };
}

/**
 * Shows a shared verdict, read only, when the URL hash holds one. Renders
 * nothing otherwise, so the normal workshop is untouched.
 */
export function SharedVerdict() {
  const [loaded, setLoaded] = useState<Loaded>({ kind: "none" });

  useEffect(() => {
    if (!flags.shareLink) return;
    let live = true;
    const load = () =>
      void readHash().then((result) => {
        if (live) setLoaded(result);
      });
    load();
    window.addEventListener("hashchange", load);
    return () => {
      live = false;
      window.removeEventListener("hashchange", load);
    };
  }, []);

  if (loaded.kind === "none") return null;

  function leave() {
    history.replaceState(null, "", window.location.pathname);
    setLoaded({ kind: "none" });
    window.scrollTo({ top: 0 });
  }

  return (
    <section className="mx-auto grid max-w-6xl gap-6 py-8" data-shared-verdict>
      {loaded.kind === "bad" ? (
        <p role="alert">{copy.verdict.share.badLink}</p>
      ) : (
        <>
          <h2 className="text-label caps">
            {copy.verdict.share.sharedHeading}
          </h2>
          <SantaReveal {...loaded.props} />
        </>
      )}
      <button type="button" className={BUTTON} onClick={leave}>
        {copy.verdict.share.findYourOwn}
      </button>
    </section>
  );
}
