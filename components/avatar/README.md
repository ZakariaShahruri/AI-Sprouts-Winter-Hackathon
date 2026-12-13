# Avatar system

`<Avatar character mood speaking size? className? />` draws a character as a
layered inline SVG. The renderer (`Avatar.tsx`) is shared and knows nothing
about any one character. Each character is a **rig**: its drawings (parts) plus
a declarative config for each mood.

## Layers

Drawn in this order, back to front:

| Layer   | Kind     | Notes                                           |
| ------- | -------- | ----------------------------------------------- |
| `body`  | static   | always shown                                    |
| `prop`  | variants | clipboard, photo album, bell, gavel...          |
| `arms`  | variants | drawn over the prop so hands can hold it        |
| `head`  | static   | head, hat, ears, accessories                    |
| `eyes`  | variants | blinks on its own (CSS)                         |
| `brows` | variants |                                                 |
| `mouth` | variants | flaps while speaking, so draw **filled** shapes |
| `fx`    | variants | sweat, sparkle, steam... or `null` for none     |

`head` and the face layers sit in one group that the mood's `head` pose
(`{ tilt, dy }`) rotates and shifts.

Every variant of a layer is always in the DOM; the active one has
`data-active="true"`. CSS fades opacity over 200ms, which is the cross-fade.

## A mood

```ts
smug: {
  eyes: "smug", brows: "raised-one", mouth: "smirk",
  arms: "crossed", prop: "tucked", fx: "sparkle",
  head: { tilt: 5 },   // optional, static, survives reduced motion
  anim: "settle",      // none | settle | ponder | shake | droop | bounce
}
```

The pose has to read **without** animation: `anim` is only a flourish.
Unknown moods fall back to the rig's `defaultMood`.

## Adding a character (Stage 4)

1. Create `characters/<id>/parts.tsx` exporting `<ID>_PARTS = { ... } satisfies RigParts`.
   Draw on a 120 x 120 grid (or set `viewBoxSize`). Name variants after the pose,
   not the mood, so moods can share them.
2. Create `characters/<id>/moods.ts` with
   `<ID>_MOODS = { ... } as const satisfies Record<MoodOf<"<id>">, TypedMoodConfig<typeof <ID>_PARTS>>`
   (one entry per mood in `docs/CHARACTERS.md`; a typo in a variant name is a
   type error), then export `<ID>_RIG: CharacterRig`.
3. Register it in `registry.ts`. Until then the renderer shows a labelled
   placeholder.
4. Copy `characters/bolt/moods.test.ts` for the new character.
5. Optional effect animations: give an fx group one of the classes
   `avatar-fx-float`, `-rise`, `-twinkle`, `-fade`, `-drip`. They only run while
   that variant is active.

Do not edit `Avatar.tsx` or `AvatarLayer.tsx` to add a character. New keyframes
go in `avatar.css` and must use only `transform` and `opacity` (a test checks).

## Motion

- Listening: slow breath on the whole figure, blink every ~5s.
- Speaking (`avatar--speaking`): mouth flap plus a gentle bob.
- `prefers-reduced-motion: reduce` turns off every animation and transition.
  The static pose for the mood still shows.

## Accessibility

The `<svg>` has `role="img"` and `aria-label="Bolt, smug"`. All drawn layers sit
in one `aria-hidden` group.

## Types

`types.ts` mirrors the character contract locally. Once `lib/characters.ts` is
merged, replace it with imports from there.

Try it at `/lab/avatar`.
