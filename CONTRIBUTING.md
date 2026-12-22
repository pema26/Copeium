# Contributing to Copeium

## Report a problem or suggest an improvement

Check existing issues first. For a bug, include the extension version, Gmail or Outlook Web if relevant, what you expected and how to reproduce it. For an improvement, describe the problem and how your proposal would help. [Existing issues](https://github.com/pema26/Copeium/issues) · [Bug report](https://github.com/pema26/Copeium/issues/new?template=bug-report.yml) · [Feature request](https://github.com/pema26/Copeium/issues/new?template=feature-request.yml)

GitHub issues are public. Leave out full emails, names, addresses, employer and recruiter identities, reference numbers, message IDs, private links and confidential screenshots. To share a diagnostic report, choose **Check this tab → Copy safe diagnostics** in the Copeium popup, then review the report before pasting it into the issue.

## Develop and test

Use the commands in the [README](README.md) to build and test a clean checkout. Describe observable behaviour, expected results and supported provider surfaces in changes.

Reproduce provider bugs with fictional text and a minimal synthetic fixture. Remove addresses, subjects, identifiers and private markup from reports. Use tests for both the desired transformation and the closest protected context (for example, an adjacent outgoing card).

For a new phrase variation, identify its existing rule, record the public reference or grammatical rationale, and test overlap with shorter rules. Submit new humorous replacements for wording review. Keep the core engine independent of provider selectors.

## Suggest a rejection phrase or rewrite

Share a short fictionalised example and a suggested punchline. Include enough context to tell a hiring decision from feedback, a deadline or an invitation. [Rewrite suggestion](https://github.com/pema26/Copeium/issues/new?template=rewrite-suggestion.yml)

If you want to contribute the change directly, fork the repo and open a pull request with the phrase variation or proposed rule and a fictional test case. The maintainer reviews the wording and decides what goes into the bundled dictionary in a future release. Use **Settings → Replacement dictionary → Add custom rule** to try a rewrite privately. [Bundled dictionary](src/rules/dictionary.json)

## Other changes

Changes to storage, permissions or network behaviour require corresponding privacy and test updates. Keep deployment and store submission separate from local development.
