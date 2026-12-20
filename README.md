# Objection, Santa!

🥈 **2nd place at the AI Sprouts Winter Hackathon 2026**

![Objection, Santa! Three elves argue in Santa's courtroom](docs/images/cover.png)

**Try it:** https://santas-workshop-gift-finder.vercel.app

Three elves argue about what to get someone for Christmas, and Santa settles it.

You describe a (made up) person and a budget. The AI comes up with gift ideas that fit, then three elves, each with their own opinion about what makes a good gift, debate them live. You can shout from the gallery or cheer for an elf while they argue. At the end Santa gives each elf his ruling, picks the gift and writes it a gift tag.

Built for the AI Sprouts Winter Hackathon by Zakaria Shahruri and Salina Giri.

## The elves

- **Bolt** is the practical one. If it won't get used every week, he isn't interested.
- **Holly** is the sentimental one. She wants a gift with a story behind it.
- **Jinx** is the chaotic one. He wants the gift that makes everyone in the room gasp.
- **Santa** listens to all three and makes the call.

More about them in [docs/CHARACTERS.md](docs/CHARACTERS.md).

## Running it locally

You need Node 24 and an OpenAI API key.

```bash
npm ci
cp .env.example .env.local   # then put your key in OPENAI_API_KEY
npm run dev
```

Open http://localhost:3000. Without a key or internet connection the app falls back to replaying recorded sessions for the sample recipients.

To work without spending API credit, set `AI_MOCK=1` in `.env.local`. The app then answers from built-in sample data instead of calling OpenAI.

## Tests

```bash
npm run verify   # formatting, lint, types and unit tests
npm run e2e      # browser tests against a production build, in mock mode
```

CI runs both on every push. The tests never call the real API.

## How it works

Each elf is its own AI call with its own personality, and they all read the same running transcript, so they actually respond to each other. The gift ideas and Santa's verdict come back as structured data that we validate before showing it, and the server makes sure nothing goes over budget. The details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Built with

Next.js, TypeScript, Tailwind CSS, the OpenAI API, zod, Vitest and Playwright, with Vercel for hosting.

## Credits

The elf and Santa illustrations are our own. Third-party libraries and their licences:

| Library | Licence |
|---|---|
| Next.js | MIT |
| Tailwind CSS | MIT |
| OpenAI Node SDK | Apache-2.0 |
| zod | MIT |
| Motion | MIT |
| canvas-confetti | ISC |
| html-to-image | MIT |
| Vitest | MIT |
| Testing Library | MIT |
| Playwright | Apache-2.0 |
| axe-core | MPL-2.0 |

Fonts:

| Font | Licence |
|---|---|
| IM Fell English (via Google Fonts) | SIL Open Font License |
| Spectral (via Google Fonts) | SIL Open Font License |

All recipients in the app are fictional.
