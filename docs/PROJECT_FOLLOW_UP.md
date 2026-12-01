# ECG Studio follow-up

**Updated** 2026-12-01  
**Live** [GitHub Pages](https://dormandel.github.io/12-Lead-ECG-Generator-HTML/) · [release commit](https://github.com/DorManDel/12-Lead-ECG-Generator-HTML/commit/9c80c8467af591044623557193ff471206b988c2)

## Current state

| Area | Evidence | Next check |
| --- | --- | --- |
| Desktop and mobile | Pages serves the release branch. The release supports desktop/mobile routing, shared waveform state, lead selection and right-sided views. | Run an interaction pass on a physical Android phone in both orientations and compare with desktop. |
| Print / PDF | Tests verify the attribution, opt-in rhythm name, 12 leads plus rhythm strip and calibration geometry. | Print at actual size and measure the 1 mV, 200 ms calibration pulse. |
| Waveform engine | 20 automated tests passed on the release. The [engine branch](https://github.com/DorManDel/12-Lead-ECG-Generator-HTML/commit/c9c6d3dd080eb101b81c64f1dcde18b039bb0865) passed 23 tests, including isolated-engine parity. | Use the engine lab to compare morphology and timing, then seek clinical review of representative teaching patterns. |
| Contact and feedback | Mobile About & Contact links to GitHub Issues. The separate feedback prototype simulates submission and editing. | Review the prototype before connecting a provider or adding the form to the app. |
| Traffic | No analytics integration was found in the checked release. | Choose the site metrics and validate visits after activation. |

## Feedback proposal

- Add **Share feedback** to mobile **About & Contact** and the corresponding desktop information entry. Keep **Report a bug on GitHub** as a secondary link.
- Use five one-tap options with subtle red-to-green accents and a neutral **Not sure** option. Keep each rating unselected by default. The four metrics cover device layout, ease of use, learning value and waveform realism. Show **Poor** and **Excellent** over scores 1 and 5. Ask which role best describes the respondent, with Student, Physician, EMT / Paramedic, Nurse, Instructor / Educator, Other and Prefer not to say. Let respondents skip every field, including sending a blank form. Offer an optional comment and reply email. After a successful submit, show a brief confirmation that respects reduced-motion preferences. Ask for the rhythm or lead in trace reports, and leave out patient information.
- Default delivery proposal: the ECG-styled HTML form posts to an owner-managed [Formspree](https://formspree.io/) endpoint. Store submissions in the provider dashboard. Send a notification with the subject **New ECG Studio feedback** and label matching mail **ECG Studio / Feedback** in Gmail. Confirm the exact sender and subject from a test notification before saving the Gmail filter.
- Alternative: [Google Forms](https://support.google.com/docs/answer/2839588) for the form, [response notifications and Google Sheets](https://support.google.com/docs/answer/139706) for review. This provides a direct spreadsheet workflow with Google's form UI.
- Acceptance: test one anonymous submission and one with a reply address on desktop and phone, verify dashboard entries and correctly labeled email, and confirm the form gives a clear retry state if delivery fails. Keep actual responses out of GitHub and PCM.

## Visitor measurement proposal

Use [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/about/) on the live Pages host. Filter to the ECG project paths and report visits and page views over time. Use device and referrer breakdowns when available. Treat visits as aggregated activity, not a count of named people. The tool starts measuring after installation. The experimental build and review form should stay outside the production totals. Keep optional reply contact information in the feedback system.

## Cross-site insights proposal

The private review now includes a sandbox dashboard with sample ECG Studio and Portfolio traffic, feedback, filters and test notifications. It changes sample data only, in the browser.

- Start with ECG Studio and a reusable site registry keyed by site ID. Use aggregate visits and views by path and time as the site-wide metric. Verify Cloudflare analytics reads for the configured site before depending on an API. Keep any provider credentials server-side.
- Keep feedback separate from visits. Use the optional, self-reported role for respondent breakdowns only. Count blank submissions separately and exclude both missing and Not sure values from averages. Show the number of answered ratings with every mean. The comment view is owner-only, and reply addresses stay in the feedback system.
- Send one notification per new useful submission. Use a digest or a milestone threshold for visits. Aggregate metrics and notifications must be verified with a real submission, a deliberate test visit and a reload before onboarding additional sites.

## Priorities

1. Review the feedback wording and choose the delivery option.
2. Finish the Android and print acceptance checks.
3. Connect feedback, test delivery and tagging, then enable aggregate site metrics and validate that mobile/desktop redirects do not double-count a navigation.
4. Review the engine lab and use concrete rhythm/lead examples to prioritize morphology, calibration and teaching-guide improvements.

Track the project checkpoint and owner decisions in [PCM](https://github.com/DorManDel/ProjectContextManager/tree/main/projects/ecg-generator).
