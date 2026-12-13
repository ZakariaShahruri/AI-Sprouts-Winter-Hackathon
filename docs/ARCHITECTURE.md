# Architecture

## Overview

```
Browser (Next.js client)
  form -> workshop state -> debate stage -> Santa's verdict
             |   ^ heckles and cheers
             v   |
         debate loop  ->  speech (browser TTS)
   |                 |                    |
   | POST            | POST, streamed x6  | POST
   v                 v                    v
/api/ideas        /api/elf            /api/santa      (server only, holds the API key)
   \_________________|____________________/
                     |
              lib/ai/client  ->  OpenAI Responses API
```

The browser runs the debate and the server stays stateless. Every API route makes exactly one model call. The client keeps the transcript and decides whose turn it is. We went this way for a few reasons:

- Heckles and cheers are just extra transcript entries between turns. No sessions or websockets needed.
- If one turn fails, we retry that turn. The rest of the debate is fine.
- The offline replay mode can stand in for the network layer behind the same interface.
- Every request is short, so serverless time limits never come into it.

## Client states

```
idle -> gatheringIdeas -> ideasReady -> debating -> judging -> verdict
                                           ^  |
                                 heckle / cheer (stays in debating)

any step can fail -> error (retry, or switch to replay mode)
verdict -> "ask again" -> gatheringIdeas, with the previous gifts excluded
verdict -> "save" -> adds to the saved list, stays on verdict
```

## Data shapes

Defined once with zod in `lib/schemas.ts`. The TypeScript types are inferred from the schemas.

```ts
Recipient {
  name: string            // 1-40 chars, fictional
  ageGroup: 'kid' | 'teen' | 'adult' | 'senior'
  interests: string[]     // 1-8
  budget: number          // 1-10000
  vibe?: string           // up to 80 chars
  notes?: string          // up to 200 chars
}

Gift {
  id: string
  name: string
  description: string     // up to 160 chars
  estimatedPrice: number
  category: 'useful' | 'meaningful' | 'wild'
  whyItFits: string       // up to 140 chars
}

ElfId = 'bolt' | 'holly' | 'jinx'

TranscriptEntry =
  | { kind: 'elf', elf: ElfId, text, mood, championGiftId, targets?: ElfId }
  | { kind: 'heckle', text }               // up to 120 chars
  | { kind: 'cheers', tally: Record<ElfId, number> }

Verdict {
  pickGiftId: string
  reason: string
  rulings: Record<ElfId, string>
  crowdNote?: string
  tagPoem: [string, string, string, string]
  card: { priceRange, whereToFind, wrappingTip, pairsWellWith }
  santaMood: 'delighted' | 'amused' | 'pondering'
}
```

## API

### POST /api/ideas

Request: `{ recipient, exclude?: string[] }`
Response: `{ gifts: Gift[] }`, 5 or 6 gifts with at least one per category.

One model call with structured output. Anything priced over the budget is removed on the server. If fewer than four gifts are left, we ask once more with a stricter instruction. Returns 400 for a bad request and 502 if the model call fails twice.

### POST /api/elf (streamed)

Request: `{ elf, round, recipient, gifts, transcript }`
Response: a plain text stream.

The elf's line streams first. Then come a delimiter and one line of JSON:

```
I've run the numbers. The mug gets used twice a day... Holly, a scrapbook can't keep coffee warm.
<<<META>>>{"mood":"smug","championGiftId":"g2","targets":"holly"}
```

The client shows everything before `<<<META>>>` as it arrives. It holds back the last few characters so half a delimiter never flashes on screen. Once the stream ends, the JSON is parsed. If it's missing or broken, the elf gets a neutral mood and we work out the champion gift by matching gift names in the text.

We stream plain text instead of JSON so the bubbles can type out live. The trailer is small enough that losing it doesn't matter.

### POST /api/santa

Request: `{ recipient, gifts, transcript }`
Response: `{ verdict }`

The pick has to be one of the gifts and has to fit the budget. If it doesn't, we ask once more. If that also fails, we pick the in-budget gift with the most support (championed by elves plus cheers) and use a reason we wrote ourselves. Either way the user always gets a verdict.

## Server side

- `lib/ai/client.ts` is the only file that talks to OpenAI. It exposes two functions, `callJson(schema, params)` and `streamText(params)`. `callJson` uses the Responses API's structured output (a JSON schema built from the zod schema) and validates the answer again before returning it. A bad answer throws an `AiOutputError` that says why (empty, invalid JSON, schema mismatch, refusal, truncated). It has a 20 second timeout and retries once on rate limits, server errors or a timeout.
- No temperature is sent (reasoning models reject it), so each character's style comes from its prompt alone. Reasoning tokens count toward the output limit, so token limits need some headroom.
- Prompts live in `lib/prompts/` as plain functions that take input and return the system prompt and messages. They do no I/O, which makes them easy to test and tweak.
- Models are set with env vars: `OPENAI_MODEL` as the default (`gpt-6.2-sol` if unset), plus optional `ELF_MODEL` and `SANTA_MODEL`.
- Inputs are validated, string lengths are capped, and there's a simple per-IP rate limit on the API routes.
- Recipient data isn't logged.
- `GET /api/health` reports that the server is up. It only calls the model when asked with `?ai=1`, so routine checks cost nothing.

## Mock AI mode

With `AI_MOCK=1`, the client never calls OpenAI. It answers from sample data registered in `lib/ai/mock.ts`, and streams it in small chunks just like the real API. Tests can also make it time out, return broken JSON or cut a stream short, to exercise the fallbacks.

All tests and CI run in this mode. The client refuses to start in mock mode on a production deployment.

## Testing

- Unit, prompt, component and route tests use Vitest. They sit next to the files they test.
- Browser tests use Playwright against a production build in mock mode, with axe checking accessibility on each screen.
- CI (GitHub Actions) runs formatting, lint, type checks, all tests and the browser tests on every push. `main` only accepts changes through pull requests that pass all of them.

## Replay mode

For each sample recipient, `lib/demo/` holds a full recorded session: ideas, six turns and a verdict. A `DataSource` interface has two implementations: the live one calls the API, and the replay one plays back recordings with fake typing speed.

Replay mode switches on when the ideas request fails twice, when the browser is offline, when the URL has `?demo=1`, or when `NEXT_PUBLIC_FORCE_DEMO_MODE=true`. A banner says it's on. Heckles still get a reaction, from a small set of prewritten lines.

## Folder layout

```
app/
  layout.tsx, page.tsx
  api/ideas/route.ts
  api/elf/route.ts
  api/santa/route.ts
components/
  workshop/   form, presets, interest chips, budget input
  ideas/      idea cards
  debate/     stage, elf avatar, bubble, typing indicator, heckle bar, cheers
  verdict/    Santa's reveal, rulings, gift tag, gift card
  list/       saved list
  ui/         shared bits: buttons, snow, mute toggle, error banner
hooks/        useWorkshop, useDebate, useSpeech, useGiftList
lib/
  ai/         model client
  prompts/    ideas, elf, santa
  schemas.ts
  characters.ts   one source of truth for each character
  budget.ts
  stream.ts       splits the streamed text from the meta trailer
  demo/           recorded sessions and the replay data source
  presets.ts
```

## When things go wrong

| What fails | What happens |
|---|---|
| Form input is invalid | Inline message, submit stays disabled |
| Ideas request fails | One automatic retry, then an error with "try again" or "use replay mode" |
| An elf turn dies halfway | Partial text stays, with a retry button on that bubble. The debate can carry on without it. |
| Meta trailer is missing | Neutral mood, champion guessed from the text |
| Santa fails | Retry, then the fallback pick |
| No speech support | Mute button is hidden, nothing else changes |
| Something throws while rendering | Error boundary with a reset button |
