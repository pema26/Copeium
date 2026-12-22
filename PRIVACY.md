# Copeium privacy policy

Copeium processes received mail locally in your browser to show alternative wording. The extension makes no external runtime requests and sends no user data to the developer or any third party. Copeium has no backend, advertising, analytics or account registration. The developer does not sell user data or use it for advertising, creditworthiness or lending.

## What the extension reads

During setup, Copeium explains what it reads. You must select **Agree and enable Copeium** before it inspects mail. It uses the current mailbox view, rendered message structure and header cues on supported Gmail and Outlook web pages to recognise received mail. Header cues can include displayed account, sender or recipient names and email addresses. In Sanity Mode, Copeium reads eligible body text into memory to classify it, match phrases and restore the original display. Copeium does not automatically save mail bodies, subjects, names or email addresses. It does not request mailbox API access, access credentials, open attachments or update the message on the server.

After setup, **Check this tab** can inspect the current supported mailbox view, including eligible message text, to report whether Copeium can recognise and rewrite messages there. It can do this even in Original Mode or while automatic rewriting is disabled. The report shows the mail site, extension state and counts in the popup. It excludes message text and is neither saved nor sent to the developer.

The page shares its rendered DOM with the content script. Other code with access to that DOM can observe the currently visible text. Your email provider continues its own normal network activity.

## Community links and diagnostic reports

**Try a sample rejection** uses fictional messages bundled with Copeium. The demo reads no mailbox data and writes no reading preferences, counters or achievements.

**Copy safe diagnostics** writes the report you see in the popup to your clipboard when you select it. The report contains the version, supported mail site, status, relevant extension settings and aggregate results. It excludes mail text, account details, message identifiers, fingerprints and private URLs. Copeium does not send the report anywhere.

**Community & Feedback** links open GitHub when you select them. GitHub handles those visits and anything you choose to submit under its own privacy policy. GitHub issues are public. Use fictional examples and review any text you paste before posting. [GitHub privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)

## What stays on this device

- Chrome extension local storage holds your setup choice, preferences, rule switches and custom dictionary text you enter or import. Enter only text you want saved as a rule.
- Achievements are selected by default during setup. You can clear that selection before agreeing to enable Copeium or turn achievements off later. Statistics are independently off by default. Each enabled tracker saves separate totals for distinct rejections, phrases rewritten on the first counted view and reading mode switches. To count each eligible message once, it saves a keyed fingerprint computed locally from the mail host and a provider message identifier. Copeium sends that raw identifier only from the content script to its local extension worker for this calculation and does not save it.
- A fingerprint links repeat views on this installation. Anyone with the secret, fingerprints and candidate message identifiers could test for a match. This metadata is pseudonymous. Mail without a recognised stable message ID is skipped for counting. Each tracker stops counting new messages at 8,192 remembered rejections.
- Copeium saves preferences, custom rules, counters, fingerprints and the randomly generated installation secret in Chrome extension local storage without adding its own encryption at rest.
- If you grant optional desktop notification permission, Copeium displays the name of a newly unlocked achievement through Chrome on this device. Notifications contain no email text, sender information, subjects or message identifiers.
- An exported dictionary is written to the file you choose to download. It contains rules and switches. It excludes optional activity and the installation secret.

## Your controls

Original Mode restores the sender’s wording. Turning off **Extension enabled** stops automatic rewriting. Disabling a tracker pauses new records and preserves its history. **Settings → Reset activity → Erase activity** removes both trackers’ counters, fingerprints and the installation secret. Future eligible views can then be counted again if tracking stays on. **Restore default settings** removes customisations and pauses statistics while keeping your achievement choice and saved activity. Removing the extension clears its Chrome local storage. Exported dictionary files remain under your control.

Copeium uses this data in accordance with the Chrome Web Store User Data Policy, including its [Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use).
