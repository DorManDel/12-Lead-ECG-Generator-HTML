# Activate ECG Studio feedback and traffic reporting

The GitHub Pages release is a static site. This change links a shared form from the mobile menu directly below **Manual / Guide** and the desktop chart toolbar. The existing About & Contact and Manual links are also available. The form runs independently in a new tab so the current simulator session stays open. The private review uses the same form code with simulated delivery.

## Feedback

1. Create an owner-managed form in [Formspree](https://formspree.io/) and verify its notification address. Use the public form ID from its `https://formspree.io/f/…` endpoint as `feedbackFormId` in `js/site-services.js`.
2. Keep the Formspree submissions dashboard and any linked Sheet private. On an eligible plan, [connect the Google Sheets plugin](https://help.formspree.io/articles/plugins/use-google-sheets-to-send-your-submissions-to-a-spreadsheet) and authorize it with the owner’s Google account. Formspree creates the destination spreadsheet. Move that original file into **ChatGPT / ECG Generator**, preserving its access, then send another test submission to confirm new rows still arrive. The direct Forms-to-Sheets alternative uses the Google Forms interface.
3. Send a synthetic test from the production-like build. Verify the provider recorded it, the optional reply address works, and the owner notification arrives with the expected subject. Verify a second mobile submission with every optional field blank. Keep the production ID unset until the target inbox and storage are verified. While it is unset, the feedback page offers a GitHub Issues link.

The real form sends ratings, optional role, optional comment and optional reply address. Each event includes the project name. Omitted ratings are absent; Not sure remains explicit. Avoid including reply addresses in aggregate dashboards. The client keeps answers available when delivery cannot be confirmed. A timeout may occur after the provider accepted the request.

## Visits

1. Open [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/) and choose **Add a site**. Under **Set up hostname**, type or paste the value below into the editable field. A list with no active Cloudflare sites is normal for a hostname served from GitHub Pages. Select the option that appears for the typed hostname, then choose **Done**.

   ```text
   dormandel.github.io
   ```

   During **Installation**, copy the generated snippet. If you already left this screen, open the site's **Manage site** to find it again. Use the public beacon token in the snippet as `webAnalyticsToken`.
2. Visit the live simulator on desktop and phone and verify visits and page views in Cloudflare. Filter to `/12-Lead-ECG-Generator-HTML/` and its mobile layout. The loader excludes the form, embedded previews, and the initial page of an automatic device redirect. Intentionally switching layouts can register a new page view.
3. View results in Cloudflare first. Join aggregate reporting to the private cross-site dashboard only after the pilot is verified. Avoid storing identities, waveform settings or feedback content in traffic reporting.

Rollback either connection by clearing its public configuration field and redeploying the release. Removing the analytics snippet stops new collection from that build. The private mock dashboard uses sample data.
