# Copeium

Copeium gives familiar recruitment rejection emails a humorous rewrite when you open them in Gmail or Outlook Web in desktop Chrome. **Sanity Mode** displays eligible rewrites. **Original Mode** restores the sender’s wording. The message stored in your mailbox keeps its original text.

> “Unfortunately, we will not be progressing your application.”
>
> “Fortunately, we will be missing out on your talent.”

## Install from the Chrome Web Store

In desktop Chrome, select **Add to Chrome**. Open the Copeium popup and choose **Try a sample rejection** to compare both modes with fictional mail. Return to the popup, review the disclosure and select **Agree and enable Copeium** when you’re ready. Refresh any Gmail or Outlook Web tab you already had open. [Install Copeium](https://chromewebstore.google.com/detail/copeium/nneoejfcmahgloppbcinkhnaidfbjijm)

## Community & feedback

Find **Community & Feedback** in the popup or Settings. GitHub issues are public, so describe problems with fictional examples and leave out private mail and identifying details. If Copeium is useful to you, you can star this repository.

- [Report a problem](https://github.com/pema26/Copeium/issues/new?template=bug-report.yml)
- [Suggest an improvement](https://github.com/pema26/Copeium/issues/new?template=feature-request.yml)
- [Suggest a funny rejection rewrite](https://github.com/pema26/Copeium/issues/new?template=rewrite-suggestion.yml)
- [Browse issues](https://github.com/pema26/Copeium/issues) · [Contribution guide](CONTRIBUTING.md)

## Install from source

1. Install Node.js 22.12 or later. Run `npm ci`, then `npm run build` in this folder.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select `dist`.
3. Open the Copeium popup, review the disclosure and select **Agree and enable Copeium**. Refresh any Gmail or Outlook Web tabs that were already open.
4. Open a received recruitment rejection in Sanity Mode. To try it with fictional mail, send the first sentence above from a separate account and open the delivered copy in Inbox.

## Use Copeium

Open the popup to change modes or turn off the extension. If an open message stays as written, choose **Check this tab** for an explanation and the next action. Expand **Diagnostic details** to review the report, then use **Copy safe diagnostics** if you choose to share it.

In **Settings → Replacement dictionary**, browse built-in rules, turn individual rules off, or add private rules. For example, add “the hiring panel met” as a matching phrase and “the council has convened” as the replacement, then try it in a message with a clear recruitment rejection. **Export dictionary** saves your rules and switches as JSON. **Import JSON** replaces the current rules and switches with those in the file after you confirm.

Settings also offers local activity tracking and optional desktop notifications when you unlock achievements. Copeium processes mail and stores settings on your device. [Privacy policy](PRIVACY.md)

## Limitations

- Copeium rewrites eligible received messages you open in Gmail or Outlook Web. Subjects, inbox previews and search use the sender’s original wording.
- Unfamiliar wording and some mailbox layouts may be skipped. Copeium uses the message body to recognise a hiring rejection. It preserves recognised practical wording such as deadlines and feedback instructions.
- Copeium runs in desktop Chrome. The standalone Outlook and mobile mail apps are outside its scope.
- Achievements and statistics require a stable provider message ID. Some Outlook layouts can show a rewrite even when the message can’t be counted. Reopening a counted message adds nothing.

## Version 1.1.0

Try a fictional rejection before enabling the extension, compare both reading modes, and revisit the demo from Settings. Tab checks now give plain-language guidance alongside the optional safe report. This version includes the community links and broader rejection coverage prepared for 1.0.2.

## Develop and test

- `npm test` runs the unit tests.
- `npx playwright install chromium --no-shell` installs the browser test runtime.
- `npm run test:browser` builds Copeium and tests it against fictional Gmail and Outlook fixtures.
- `npm run package` creates the extension ZIP in `release/`.

Copeium’s source is available under the MIT licence. [Licence](LICENSE)
