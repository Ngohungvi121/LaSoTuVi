# Copilot instructions

## Upstream

- This repository is a modified copy of https://github.com/Renhuai123/ziwei-doushu, based on its `main` branch at commit `51899f9`. Preserve upstream history, attribution, licenses, and local changes including Vietnamese localization.
- `origin` is this copy; `upstream` is the original repository. If `upstream` is absent, add it with `git remote add upstream https://github.com/Renhuai123/ziwei-doushu.git`. To inspect changes, run `git fetch upstream` and `git log --oneline HEAD..upstream/main`. Review changes and ask before merging or otherwise modifying the working tree; do not overwrite local customizations.

## Commands

CI uses Node.js 22 and npm with the committed lockfile and `.npmrc`.

```sh
npm ci
npm run dev          # chart demo: http://localhost:3000/chart
npm run build        # production build
npm run typecheck
npm test             # all registered regression scripts
npm exec -- tsx scripts/regression/chart-entry.test.ts  # one test file
```

Tests are standalone `tsx` scripts in `scripts/regression/`, not a test-runner discovery suite. Add new regression scripts to the `test` command in `package.json`. CI runs typecheck and the full regression suite.

## Architecture

- This is the open-source snapshot of a Zi Wei Dou Shu charting engine, with a Next.js App Router demo. `/chart` uses `BirthForm` and `lib/ziwei/share.ts` to prepare birth data, calls `generateChart` in the browser, then renders `ChartBoard` and `InsightPanel`. `ChartBoard` owns the natal/decade/year navigation.
- `lib/ziwei/algorithm.ts` assembles the chart using `iztro`, `lunar-javascript`, school tables and related calculation modules. Pattern recognition and classical material live separately in `lib/ziwei/patterns*.ts` and `lib/classics/`. `research/` contains lecture notes and data, and is excluded from TypeScript checking.
- The upstream snapshot does not contain the hosted interpretation database, AI prompts, or backend routes. This copy adds `/api/interpret` with Gemini and OpenAI-compatible providers, configured in local-only `/settings`; credentials are stored unencrypted in gitignored `.ai-providers.local.json` and legacy `GEMINI_API_KEY` remains a fallback. Bind the server to loopback and do not deploy publicly without authentication, credential isolation, outbound URL controls and usage limits. `/api/heming` remains unavailable. Chart generation itself does not require an API key.
- Follow `AGENTS.md` for the installed Next.js version: consult the relevant guide under `node_modules/next/dist/docs/` before changing Next.js code.

## Charting conventions

- `BirthInfo.hour` is a branch index 0–11, not a 0–23 clock hour. `generateChart` expects a Gregorian chart date already adjusted for day rollover; it does not use `BirthInfo.longitude` to correct the hour. For clock time and longitude, use `generateTrueSolarChart` / `resolveTrueSolarBirthInfo` in `chart-entry.ts`; the web form uses `formToBirthInfo` in `share.ts`.
- Keep the form and library entry paths consistent: true solar time determines both the hour branch and date rollover. By default, late Zi at true solar time 23:00–23:59 uses the next chart day. The form uses fixed UTC+7 for Vietnam and UTC+8 for Chinese locations; the library entry supports an explicit standard UTC offset. Neither form handles historical time zones or daylight saving automatically. Keep original Chinese location keys stable for shared URLs; Vietnamese names are display labels.
- Leap-month and brightness rules vary by school. Use the existing school configuration and `DEFAULT_LEAP_MONTH` rather than introducing a new implicit rule. `iztro` is configured at module load; brightness-school selection has shared module state, so consider cross-call effects.
- Chart-result changes require a source or comparison evidence and a regression test, per `CONTRIBUTING.md`. Check boundary cases such as leap months, late Zi and date changes using the existing regression scripts.
- Code is MIT licensed; datasets and lecture quotations have separate licenses. Check `DATASET-LICENSE` and `docs/tianji-ziwei/LICENSE.md` before reusing those materials.
