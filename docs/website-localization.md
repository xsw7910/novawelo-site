# Website localization, phase 1

The English root URLs remain unchanged. French (`/fr/`), Spanish (`/es/`) and German (`/de/`) have six static public pages each: the resources hub, guest sign generator, guest Wi-Fi QR generator, checkout generator, guest-guide tablet setup guide, and Fire tablet setup guide. Each locale also has a translated website privacy notice. The homepage links to the localized hubs; it is not a translated homepage. The existing PDF/Word pack, app help, terms, and the four remaining English guides are explicitly marked as English wherever linked from the localized hubs and pages. The interactive demo is reached through the English homepage and has a language selector of its own.

## Maintenance

- Edit the public copy in `locales/fr.json`, `locales/es.json` or `locales/de.json`.
- The sign generator's form and words are generated for English too: edit `signs` in `locales/en.json` and the other three, never the part between the `signs` markers in `tools/guest-sign-generator/index.html`. The words printed on the signs are in `assets/guest-signs-copy.js`.
- Run `python3 scripts/build_i18n.py` and review the generated HTML, JS copy file, English reciprocal navigation, and sitemap changes. The committed files are what GitHub Pages serves, with no runtime translation service or build server.
- Run `python3 scripts/build_i18n.py --check` to detect stale generated outputs, `python3 -m unittest discover -s tests -v` for browser and static acceptance, and `node --test tests/*.test.cjs` for generator logic. Set `CHROMIUM_PATH` if using an existing Chromium installation.
- Increment script/style version references when changing cached assets. Locale-specific URL groups explicitly advertise reciprocal self-canonicals and hreflang for `en`, `fr`, `es`, `de`, plus the English equivalent as the fallback `x-default`. Do not add hreflang for a page with no substantial translated equivalent. Locale privacy pages mirror the English privacy page's existing sitemap exclusion.
- The IndexNow allowlist admits only the six intended marketing paths under the three locale prefixes; the existing post-deploy workflow remains in place. Search discovery and indexing are not guaranteed by sitemap submission or IndexNow receipt.

The generator pages load only local assets and do not load the analytics script. Their Wi-Fi credentials, property names, private instructions and generated outputs stay in the browser. Localized marketing consent uses the existing opt-in choice and measurement scope, with locally translated text and privacy links; if translated consent copy is missing, analytics fails closed on that locale. No new tracking events or identity stitching are introduced.
