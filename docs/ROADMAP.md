# Find a useful task

These are proposals. Check [open issues](https://github.com/samarthpatil99/DawaSetu/issues) for work in progress. Reproduce the problem before changing code. If a feature already works, share the evidence and move on. Read the [contribution and licensing notes](../CONTRIBUTING.md) first.

## Start with a small investigation

| Task | Where to start | What to show |
| --- | --- | --- |
| Check keyboard navigation | HomeScreen | Record the Tab order through search, suggestions and results. Flag any unreachable control. |
| Check phone layout | MedicineBasketModal | At 320 and 390 pixels, verify long names, totals and buttons remain readable. |
| Review Hindi search | bilingualSearch | Compare five existing Hindi and Roman spellings. Record any differences in result IDs. |
| Check the no-key map | PharmacyLocationMap | Deny GPS and omit the Maps key. Confirm a locality and fallback explanation remain available. |
| Test print layout | printablePass | Preview a fictional multi-item pass on A4 and narrow paper. Identify clipped fields. |
| Document Windows setup | README | Verify the quick start in PowerShell on Node 24 and document reproducible issues. |

## Search and language

| Task | Entry point and acceptance check |
| --- | --- |
| Match whole short terms | In bilingualSearch, prevent a word like “carpet” from matching “pet”. Keep intentional Hindi and Hinglish matches. |
| Normalize internal spaces | Compare single and repeated spaces in a multiword search. Assert identical ranking. |
| Handle equivalent Unicode input | Test composed and decomposed spellings before normalizing the dictionary and query together. |
| Explain empty results | In SearchResultsView, show the active filters and a working reset action. |
| Improve Gujarati navigation | Start with nonclinical navigation labels. Include native-speaker review and English fallback. |
| Make ranking predictable | Add fixtures for exact brand matches versus typo matches and document tie handling. |

## Accessibility and usability

| Task | Entry point and acceptance check |
| --- | --- |
| Keep focus inside the basket | Test Tab and Shift+Tab, Escape and focus return to the opener. |
| Announce result changes | Check that a screen reader announces the result count once after a search. |
| Respect reduced motion | Check animated views with reduced motion enabled and preserve all actions. |
| Clarify stock indicators | Verify that status is understandable without colour in PharmacyDetailView. |
| Recover from microphone denial | In HomeScreen, verify the listening state clears and typing still works. |
| Label illustrative pickup patterns | Make the simulated nature clear on screen and on paper. Keep the text token readable. |

## Reliability and privacy

| Task | Entry point and acceptance check |
| --- | --- |
| Reject impossible coordinates | Test extractLatLngPoint with out-of-range values and callable coordinates. Align it with isValidLatLng. |
| Handle identical map points | Verify projectRouteToSvg draws finite coordinates for a zero-length trip. |
| Check cache expiry boundaries | Test just before, exactly at and after each expiry time with a fixed clock. |
| Test malformed stored data | In storage.ts, cover valid JSON with the wrong shape as well as broken JSON. |
| Warn when saving fails | Simulate denied browser storage and verify a clear message without losing the current screen. |
| Verify catalogue migration | Preserve a fictional stock edit across a schema update and include newly seeded stores. |
| Explain data deletion | Compare the privacy screen with actual cleared keys. Document what remains using fictional data. |
| Check printable text escaping | Test special characters in fictional names and addresses in exported HTML. |
| Check partial basket coverage | Test missing items and quantities. Ensure an incomplete basket cannot look fully covered. |
| Validate sample catalogue links | Check unique IDs, pharmacy stock references and city/locality coordinates in a test. |
| Reduce initial download | Measure the production bundle before and after lazy-loading a secondary view. Test navigation and loading failures. |
| Automate a browser journey | Run search, basket and a city change with external requests disabled. Verify both phone and desktop widths. |

For each proposed change, explain the user impact and provide a reproducible check. Keep all examples fictional. Avoid changing clinical rules without qualified review.
