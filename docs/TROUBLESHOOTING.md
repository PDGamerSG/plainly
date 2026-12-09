# Troubleshooting

## `npm install` fails or hangs

Use Node 20 or later (`node -v`). If a global npm config points at a private registry, run `npm_config_userconfig=/dev/null npm install`.

## The page loads but nothing happens after "Explain"

Open the browser console. If `/api/analyze` fails, Plainly falls back to the rules engine in the browser and shows a toast saying so. A `429` means the rate limit was hit; wait ten minutes or restart the dev server.

## AI explanations do not appear

`curl localhost:3000/api/status` shows which provider is active. `"ai": null` means no model key is set, or `LLM_PROVIDER` is `none`. Keys go in `.env.local`, and the dev server must be restarted after editing it. If a key is set but the report says "Rules engine", the AI call failed; the server log has the error.

## Sarvam: "Invalid language code" or no translation

`/api/translate` needs Sarvam codes such as `hi-IN`, not `hi`. Without `SARVAM_API_KEY` the translate, listen and voice buttons are hidden and the routes return `503`.

## A photo is read badly

Pick the script that matches the letter before pressing Read, use a flat, well-lit photo, and keep the text horizontal. The first photo downloads OCR data, so it is slower.

## Saved documents disappeared

The vault lives in the browser's `localStorage`. Clearing site data, private windows and a different browser or device all start empty. Restore from a backup file on the Vault page.

## `next build` fails after running `next dev`

Stop the dev server, delete `.next`, and build again. Running a production build while the dev server uses the same folder can also make the dev server slow or stale.

## Render deploy fails

Check the build log in the Render dashboard. The service builds with Node 22 and `npm ci`, so `package-lock.json` must be committed and in sync with `package.json`. A failing health check means `/api/status` did not answer; check the start log.
