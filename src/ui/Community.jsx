import React from 'react'

const repository = 'https://github.com/pema26/Copeium'
const issues = `${repository}/issues`
const issueForm = (name) => `${issues}/new?template=${name}.yml`
const actions = [
  ['Report a problem', issueForm('bug-report')],
  ['Suggest an improvement', issueForm('feature-request')],
  ['Suggest a funny rejection rewrite', issueForm('rewrite-suggestion')],
  ['Support Copeium on GitHub', repository],
]
const resources = [
  ['Browse existing issues', issues],
  ['Read the contribution guide', `${repository}/blob/main/CONTRIBUTING.md`],
]

export function RewriteSuggestionLink() {
  const [label, href] = actions[2]
  return <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
}

function Links({ items }) {
  return (
    <ul className="community-links">
      {items.map(([label, href]) => (
        <li key={href}>
          <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
        </li>
      ))}
    </ul>
  )
}

export function Community({ compact = false }) {
  if (compact) {
    return (
      <details className="community">
        <summary>Community &amp; Feedback</summary>
        <Links items={actions} />
      </details>
    )
  }
  return (
    <section aria-labelledby="community-heading">
      <h2 id="community-heading">Community &amp; Feedback</h2>
      <p>GitHub issues are public. Use fictional examples and leave out private mail, names, addresses, links and screenshots. To include a diagnostic report, open the popup and choose <strong>Check this tab</strong>, then <strong>Copy safe diagnostics</strong>.</p>
      <Links items={[...actions, ...resources]} />
    </section>
  )
}
