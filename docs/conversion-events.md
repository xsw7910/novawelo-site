# NovaWelo website conversion signals

These optional GA4 website events describe actions, not people. They are sent only after a visitor chooses Allow analytics on an analytics-enabled marketing page. Website consent, the existing analytics consent storage key, UTM allowlist, and no-ads configuration are unchanged. The three free generator pages never load analytics and generator inputs and outputs are not sent.

| Event | Meaning | Explicit event parameters |
| --- | --- | --- |
| page_view | A consented marketing page view | Existing sanitized page_location, origin-only page_referrer, page_title |
| demo_landing | Homepage was opened with the exact #demo fragment and is still at that fragment when consented page analytics starts. Once per page view; accepting again does not count twice. | None |
| demo_open | Click on a link to the homepage #demo fragment, not proof of interaction | None |
| demo_start | First interaction with the guest-display demo after consent, once per page view | None |
| demo_screen | Consented demo section opened, once per known section per page view | screen (fixed known section ID) |
| demo_language | Consented choice of demo display language, once per language per page view | language (two-letter language code) |
| edit_demo_start | First input interaction in the separate host-editing demo after consent, once per page view; never the typed text | None |
| store_click | Link to the exact NovaWelo Google Play or Amazon Appstore listing | store: google_play / amazon_appstore; place: top / bottom / page; demo_used: yes / no (same-page prior guest-demo interaction) |
| toolkit_open | Click from a non-toolkit marketing page to the resource hub | None |
| tool_open | Marketing-page click into one of the free generators | tool: wifi_qr / checkout / guest_signs |
| toolkit_download | Click on one of the eight specifically allowlisted public files; not confirmation of a saved file | format: pdf / docx; resource: host_toolkit / house_rules / parking_instructions / guest_questions |

The original toolkit's download event name and format are preserved; resource is an incremental finite label. Unknown download paths, filenames, URL queries, typed fields and private details are never included in these custom event parameters.

Reporting: compare consented website sessions/visits, guest-demo engagement, resource engagement and store-link clicks by the existing UTM source/campaign attribution. Do not sum demo_landing and demo_open as unique visitors: they intentionally distinguish arrival at the fragment from a CTA click. A click is not proof of a successful external navigation, download completion, Play/Amazon installation, payment or trial activation. Use the corresponding store's production metrics for installations and purchases; there is no cross-platform identity stitching. The demo_used parameter is scoped to a single page view, not a user's lifetime or a cross-page funnel.

For GA4 breakdowns by custom parameters, any custom dimension registration and key-event selection should be reviewed separately in the property. No GA4 console settings are changed by this code. The end-to-end tests stub the external GA tag and inspect the queued events and network requests without sending real telemetry.
