# Contributing to Copeium

## Suggest a phrase or joke

[Open a GitHub issue](https://github.com/pema26/Copeium/issues/new) with:

- A short fictionalised example of the wording you want Copeium to match.
- The phrase you would change and an optional replacement.
- Enough context to tell a completed hiring decision from feedback, an invitation or a deadline.

For example, use “The hiring panel met. Unfortunately, we will not be progressing your application.” A suggested rewrite could change “the hiring panel met” to “the council has convened.”

Leave out real employers, names, addresses, full emails, screenshots, message IDs and private links. You can try a rule for yourself under **Settings → Replacement dictionary → Add custom rule**.

## Send a pull request

Fork the repo and propose your change in a pull request. The bundled rules live in [dictionary.json](src/rules/dictionary.json). For a new variation, check whether it fits an existing rule. Include a fictional positive test and a nearby example that should retain its original wording. Run `npm test` before submitting. Run the [browser tests](README.md#develop-and-test) if your change affects a mailbox layout or display behaviour.

The maintainer reviews which phrases and jokes go into a future release. Preserve the privacy of users’ mail and keep the rewrite local to the extension.
