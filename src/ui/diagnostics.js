const hosts = new Map([
  ['mail.google.com', 'Gmail'],
  ['outlook.live.com', 'Outlook.com'],
  ['outlook.office.com', 'Microsoft 365 Outlook'],
  ['outlook.office365.com', 'Microsoft 365 Outlook'],
  ['outlook.cloud.microsoft', 'Microsoft 365 Outlook'],
])
const flagFields = [
  'ready', 'enabled', 'supportedView', 'editorOpen', 'mailboxRoot', 'inboxView',
]
const countFields = [
  'candidates', 'readable', 'rejections', 'trackableRejections', 'matchingPhrases',
  'highlightedMessages', 'readingPanes', 'messageFrames',
]

export function safeDiagnostics(version, result) {
  const report = { version, status: 'no-mail-script' }
  const platform = hosts.get(result?.host)
  if (!platform || typeof result.ready !== 'boolean') return report
  Object.assign(report, { status: 'checked', platform, host: result.host })
  if (result.mode === 'sanity' || result.mode === 'original') report.mode = result.mode
  for (const field of flagFields) {
    if (typeof result[field] === 'boolean') report[field] = result[field]
  }
  for (const field of countFields) {
    const value = result[field]
    if (Number.isSafeInteger(value) && value >= 0) report[field] = value
  }
  return report
}

export function explainDiagnostics(report) {
  if (report.status === 'no-mail-script' || !report.ready)
    return { message: 'Open Gmail or Outlook Web. If your mailbox is already open, check Copeium’s site access, refresh the tab, and check again.' }
  if (!report.enabled)
    return { message: 'Copeium is turned off.', action: 'enable' }
  if (!report.supportedView)
    return { message: 'Open a received email in your inbox. Copeium checks messages in supported reading views.' }
  if (report.editorOpen)
    return { message: 'Close the compose or reply window, then check again.' }
  if (!report.readable)
    return { message: 'Copeium couldn’t identify an open received email. Open or expand a message in your inbox and check again.' }
  if (report.mode === 'original')
    return { message: 'You’re viewing the sender’s original wording.', action: 'sanity' }
  if (report.highlightedMessages > 0)
    return { message: 'Copeium rewrote wording in an open message.', action: 'original' }
  if (!report.rejections)
    return { message: 'Copeium checked the open email and couldn’t confirm a recruitment rejection.' }
  if (!report.matchingPhrases)
    return { message: 'Copeium recognised a rejection and found no eligible rewrite.', action: 'suggest' }
  return { message: 'Copeium found eligible wording. Reopen the message and check again if the wording stays the same.' }
}
