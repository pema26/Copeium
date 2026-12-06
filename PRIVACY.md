# Copeium privacy policy

Copeium processes received mail locally in your browser so it can show alternative wording. The extension developer receives no email content, identifiers, usage reports or account information. Copeium has no backend, external runtime requests, advertising, analytics or account registration.

## What the extension reads

After you agree and enable Copeium, it inspects rendered message structure and header cues on supported Gmail and Outlook web pages to recognise received mail. It reads eligible body text into memory to classify it, match phrases and restore the original display. Header cues can include locally displayed sender or recipient details. Copeium does not save bodies, subjects, sender or recipient addresses. It does not request mailbox API access, access credentials, open attachments or update the message on the server.

The page shares its rendered DOM with the content script. Other code with access to that DOM can observe the currently visible text. Your email provider continues its own normal network activity.

## What stays on this device

- Reading preferences, rule switches and custom dictionary text are kept in Chrome extension local storage. Enter only the text you want saved as a rule.
- Achievements are selected by default during setup. You can clear that selection before agreeing to enable Copeium or turn achievements off later. Statistics are independently off by default. Each enabled feature records only aggregate counters and remembered keyed fingerprints of eligible counted messages. The fingerprint is computed locally from the mail host and a provider message identifier using a random secret generated for this installation. The raw identifier travels only between the content script and the local extension worker and is discarded after use.
- A fingerprint links repeat views on this installation. Anyone with the secret, fingerprints and candidate message identifiers could test for a match. This metadata is pseudonymous. Mail without a recognised stable message ID is skipped for counting. Each tracker stops counting new messages at 8,192 remembered rejections.
- If you grant optional desktop notification permission, Copeium displays the name of a newly unlocked achievement through Chrome on this device. Notifications contain no email text, sender information, subjects or message identifiers.
- An exported dictionary is written to the file you choose to download. It contains rules and switches. It excludes optional activity and the installation secret.

## Your controls

Original Mode and the master switch restore the message display. Disabling a tracker pauses new records and preserves its history. **Settings → Reset activity → Erase activity** removes both trackers’ counters, fingerprints and the installation secret. Future eligible views can then be counted again if tracking stays on. **Restore default settings** removes customisations and pauses statistics while keeping your achievement choice. Removing the extension clears its Chrome local storage. Exported dictionary files remain under your control.

Copeium uses this data in accordance with the Chrome Web Store User Data Policy, including its Limited Use requirements.
