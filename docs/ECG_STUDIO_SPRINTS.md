# ECG Studio sprint plan

Use one sprint at a time. Before starting a sprint, review its canvas with Dor. Capture newly reported issues as concrete tasks with the device, viewport, expected result, and a screenshot when available.

## Sprint order

| Sprint | Outcome | Acceptance |
| --- | --- | --- |
| 1. Feedback and traffic | Finish the live feedback flow with Formspree and the private Google Sheet. Enable aggregate ECG traffic measurement. | Feedback fits the menu at phone sizes. A real synthetic test reaches the inbox and original Sheet, also after moving the Sheet. A test visit appears in Cloudflare. |
| 2. Entry, walkthrough, and accessibility | Landing screen with **Learn** and **Teach**. Provide a short one-time English control walkthrough and a compact waveform-control icon. | Both roles open the same simulator engine. Role selection and walkthrough state persist locally, and the walkthrough has Skip and Replay. Common controls stay reachable by touch and keyboard in narrow desktop, portrait and landscape. |
| 3. Teacher preset library | Name and save setups in local storage. Keep copying/pasting `ECG1` codes, and add JSON import/export for a small collection. | Round-trip every waveform slider, rate, artifact and seed using the existing session codec. Preserve selected lead and right-sided display as presentation metadata. Validate the complete file before writing, preview name conflicts, and keep previous libraries readable. |
| 4. Learner references | Separate **How to use** from **Lead Explorer** and ECG learning reference. Explore a color and text toggle for lead groups. | Placement and the colored lead-group legend are distinct. Colors never carry meaning alone. The Teacher mode can still access the reference. Review the mapping and test that the waveform and grid remain legible. |
| 5. WPW waveform review | Review the current WPW pre-excitation example against a clinical source and compare it against LBBB and a normal baseline. | A clinician reviews representative traces. The delta ramp is at the onset of QRS and the PR shortening is measured from P onset. Run interval/morphology regression tests and verify desktop, mobile and print use the same updated signal. |
| 6. Learner practice | Small self-check with rhythm, wave and lead recognition using generated strips. | Explicit answer reveal with a rationale and related reference. Use reviewed examples, especially for potentially confusable patterns. Verify keyboard, screen reader and phone flows. |

## Sprint 1 canvas · Live feedback

| Item | Decision |
| --- | --- |
| Goal | Visitors can find **Send feedback** easily and their responses land in the owner-managed Formspree inbox and private Sheet. Dor can see aggregate visits for this simulator. |
| Included | Repair the mobile feedback row. Keep the desktop shortcut above the ECG paper. Configure Formspree and its Sheets integration. Use Cloudflare Web Analytics only on the ECG simulator entry pages. |
| Deferred | Role selection, onboarding, preset library, learning reference redesign, quizzes and waveform changes. |
| User action | Finish the Formspree claim, authorize Google Sheets on an eligible plan, and provide the public form endpoint. Create a manual Cloudflare Web Analytics site for `dormandel.github.io` and provide the site snippet. |
| Evidence of completion | Compare menu icon and row sizes to adjacent items at phone and landscape widths. Confirm the desktop shortcut is keyboard accessible. Send a synthetic response through the actual site, verify the inbox and the Sheet, move the original Sheet into **ChatGPT / ECG Generator**, and repeat. Confirm a live simulator visit appears in Cloudflare. |
| Rollback | Clear the corresponding public configuration value and redeploy. The feedback page falls back to GitHub Issues when its endpoint is unset. |
| Status | The feedback route and public entry points already exist. Provider activation and real delivery measurements are pending. Follow [Feedback setup](FEEDBACK_SETUP.md). |

## Sprint 2 discussion draft

- **Learn** · Practice reading rhythms and exploring leads.
- **Teach** · Create examples and save setups for lessons.
- Walkthrough copy to test on both layouts: **Choose a rhythm** / **Select a lead** / **Adjust the waveform**. Target 5–10 seconds of reading across the three highlights. Give users control over when to advance or dismiss the tour. Keep the operating guide separate from lead anatomy.
- For the desktop waveform-control icon, try a QRS outline with subtle vertical and horizontal adjustment markers. Try a small settings detail only if it stays legible. Use **Waveform controls** as the accessible name and a tooltip even when the text label is visually replaced.
- Plan translations after the English labels are accepted. Mode switching uses shared ECG session state and keeps existing direct simulator links usable.

## Reference review

- Dale Dubin's [Rapid Interpretation of EKG's](https://search.worldcat.org/title/1002826199) is a reference to discuss for lesson sequencing.
- [Merck Manual Professional's WPW reference](https://www.merckmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/wolff-parkinson-white-syndrome-wpw-syndrome) describes the short PR and the initial slur within the widened QRS. The current simulator layers an early waveform component over its normal Q/R/S terms. Check the resulting onset shape and lead-specific polarity against clinician-reviewed examples before moving that component.
- The [American Heart Association training reference](https://www.heart.org/-/media/data-import/downloadables/d/c/7/ekg-in-stemi-ucm_497584.pdf) is one starting point for the common contiguous lead-group diagram. The submitted color image is visual inspiration. Design an original legend and have a reviewer check the labels and right-sided lead treatment.

## Canvas for each subsequent sprint

Record the objective, the relevant screenshots and references, the scope for this sprint, what is deferred, the UI or data decisions Dor needs to approve, acceptance checks, dependencies, and the rollback. End the sprint with the verified revision, pass/fail evidence, and the next decision.
