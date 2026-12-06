# Copeium

Copeium gives familiar recruitment rejection emails a humorous rewrite when you open them in Gmail or Outlook Web in desktop Chrome. **Sanity Mode** displays eligible rewrites. **Original Mode** restores the sender’s wording. The message stored in your mailbox keeps its original text.

> “Unfortunately, we will not be progressing your application.”
>
> “Fortunately, we will be missing out on your talent.”

## Install from source

1. Install Node.js 22.12 or later. Run `npm ci`, then `npm run build` in this folder.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select `dist`.
3. Open the Copeium popup, review the disclosure and select **Agree and enable Copeium**. Refresh any Gmail or Outlook Web tabs that were already open.
4. Open a received recruitment rejection in Sanity Mode. To try it with fictional mail, send the first sentence above from a separate account and open the delivered copy in Inbox.

## Use Copeium

Open the popup to change modes, turn off the extension, or use **Check this tab** if an open message stays as written. In **Settings → Replacement dictionary**, browse built-in rules, turn individual rules off, or add private rules. For example, add “the hiring panel met” as a matching phrase and “the council has convened” as the replacement, then try it in a message with a clear recruitment rejection. **Export dictionary** saves your rules and switches as JSON. **Import JSON** replaces the current rules and switches with those in the file after you confirm.

Settings also offers local activity tracking and optional desktop notifications when you unlock achievements. Copeium processes mail and stores settings on your device. [Privacy policy](PRIVACY.md)

## Limitations

- Copeium rewrites eligible received messages you open in Gmail or Outlook Web. Subjects, inbox previews and search use the sender’s original wording.
- Unfamiliar wording and some mailbox layouts may be skipped. Copeium uses the message body to recognise a hiring rejection. It preserves recognised practical wording such as deadlines and feedback instructions.
- Copeium runs in desktop Chrome. The standalone Outlook and mobile mail apps are outside its scope.
- Achievements and statistics require a stable provider message ID. Some Outlook layouts can show a rewrite even when the message can’t be counted. Reopening a counted message adds nothing.

## Suggest a phrase or rewrite

Found rejection wording Copeium missed? [Open a GitHub issue](https://github.com/pema26/Copeium/issues/new) with a short fictional example and, if you have one, your suggested replacement. Leave out real names, addresses, companies and original email screenshots. Pull requests for new patterns and jokes are welcome. [Contribution guide](CONTRIBUTING.md)

## Develop and test

- `npm test` runs the unit tests.
- `npx playwright install chromium --no-shell` installs the browser test runtime.
- `npm run test:browser` builds Copeium and tests it against fictional Gmail and Outlook fixtures.
- `npm run package` creates the extension ZIP in `release/`.
