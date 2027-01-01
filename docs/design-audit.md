# Train finder and class guide audit

## Findings addressed

| Location | Finding and change |
| --- | --- |
| index.html:25, classes.html:23 | Keyboard users had to traverse the header on each page. Added skip links and improved focus visibility inside clipped controls. |
| src/map.ts:148 | Inactive station fields could keep validation errors. Disable inactive inputs and check the current pair on submit. |
| src/map.ts:206 | Several camera events rebuilt the same station labels during route fitting. Batch updates per frame, read dimensions once and reserve space for navigation controls. |
| src/map.ts:249 | A failed map left a large blank panel above mobile results. Collapse it to a status message and keep search available. |
| style.css:173 | The active navigation underline broke across two lines on phones. Use compact spacing and a filled active link on narrow screens. |
| style.css:169 | Codes such as S_CHAIR split across lines at 320 px. Keep codes intact and allow the table to scroll if needed. |
| classes.html:38 | Continuous coach motion lacked a pause control. Added bilingual pause and resume controls. Reduced motion still starts with a stationary view. |
| app.js:19 | Language and viewpoint changes recreated unrelated diagrams or fare rows. Update captions and skip fare rendering for camera movement. |
| app.js:183 | Direct comparison and class links loaded an offscreen WebGL scene. Use immediate anchor navigation and initialize the viewer when visible. |
| src/trips.ts:17 | Each lookup normalized all station aliases. Cache them per immutable timetable and test exact, ambiguous and dataset-specific matches. |

## Local checks

| Measurement | Before | After |
| --- | ---: | ---: |
| All 409 English station names, median of three passes in Node 22 | 485 ms | 4 ms |
| Station label insertions after the Dhaka to Chattogram shortcut, 1280 × 800 | 60 | 28 |
| Resource bodies on classes.html#compare, 320 × 800 | 811,782 bytes | 112,835 bytes |

These local samples compare the original checkout at 61e0451 with the audit changes before integration with the newer 428-station timetable. The lookup benchmark calls findStation once per English name against the same station array. The browser checks used Chromium, a local static server, system fonts and a blank MapLibre base style with real rail data. Label counts include both batching and edge filtering. Resource totals sum encodedBodySize for resource entries, excluding the document. Production compression, fonts and live tile latency will change results.

## Regression checks

- Run `npm test` and `npm run build`. Keep generated files in js/ aligned with src/.
- Submit empty stations, switch to train search and enter ৭০৯. Check fares, then search Dhaka to Sylhet and reverse it.
- Block the map style and verify that results stay accessible. Check both languages at phone and desktop widths.
- Open classes.html#compare with an empty cache. Check that Three.js loads only when returning to the viewer. Test pause, camera controls and reduced motion.

## Remaining limits

- src/map.ts:217 — Station pins remain outside the Tab order. Keyboard users select stations through the search fields. Label widths are estimates and need checking with production fonts.
- classes.html:35 — A screen reader review with native Bangla speakers would help validate the wording.
