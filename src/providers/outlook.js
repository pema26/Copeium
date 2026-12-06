const card =
  '[data-item-id],[data-itemid],[data-testid="message-container"],[role="listitem"]'
const readingPane =
  '#ReadingPaneContainerId,#ConversationReadingPaneContainer,[data-app-section="ReadingPane"],[role="main"][data-app-section="MailReadCompose"],[aria-label="Reading pane" i]'
const conversation = '[data-app-section="ConversationContainer"]'
const uniqueBody = '#UniqueMessageBody,[id^="UniqueMessageBody_"]'
const readDocument = '[role="document"][aria-label="Message body" i],' + uniqueBody
const emailMessage = '[aria-label="Email message" i]'
const fromHeader = '[aria-label^="From:" i],[data-testid="message-sender"]'
const toHeader = '[aria-label^="To:" i],[data-testid="message-recipients"]'
const inbox = /^\/mail\/(?:\d+\/)?inbox(?:\/|$)/i
const mailboxRoot = /^\/mail\/(?:\d+\/)?$/i
const readView = /^\/mail\/(?:\d+\/)?(?:(?:inbox|junkemail|archive|search)(?:\/|$)|deeplink\/read\/|$)/i
const currentUser = /^(?:you|me)(?:$|[,;])|\((?:you|me)\)(?:$|[,;])/i
const profile = '[aria-label^="Account manager for " i]'
const selectedFolders =
  '[role="tree"] [aria-selected="true"],[role="tree"] :is([aria-current="page"],[aria-current="true"]),[role="treeitem"][aria-selected="true"]'
const folderHeading = '[data-app-section="MessageList"] :is([role="heading"],h1,h2,h3)'
const folderContext = '[role="tree"],[role="treeitem"],' + folderHeading
const inboxLabel = /^inbox(?:\s*[,(:]?\s*\d+(?:\s+unread(?:\s+items?)?)?\s*\)?)?$/i
const label = (element) => (element.getAttribute('aria-label') || element.textContent).trim()
const itemId = (element) => element?.dataset.itemId || element?.dataset.itemid || ''

function isInboxView(doc, url) {
  if (inbox.test(url.pathname)) return true
  if (!mailboxRoot.test(url.pathname)) return false
  const selected = [...doc.querySelectorAll(selectedFolders)].filter(el => !el.closest(readingPane))
  if (selected.length) return selected.every(el => inboxLabel.test(label(el)))
  return [...doc.querySelectorAll(folderHeading)].some(el =>
    !el.closest(readingPane + ',[role="option"],[role="row"],[role="listitem"]') &&
    inboxLabel.test(label(el)))
}

function isSingleReadMessage(body, pane) {
  const message = body.closest(emailMessage)
  if (!message || !pane.contains(message)) return false
  const thread = body.closest(conversation)
  if (thread && !/^1 messages?$/i.test(thread.getAttribute('aria-label')?.trim() ?? ''))
    return false
  const scope = thread || pane
  if (!thread && pane.querySelector(conversation)) return false
  const documents = [...scope.querySelectorAll(readDocument)].filter(
    document => !document.parentElement.closest(readDocument),
  )
  return scope.querySelectorAll(emailMessage).length === 1 &&
    documents.length === 1 && body.contains(documents[0]) &&
    (!!thread || documents[0].matches(uniqueBody) || !!documents[0].querySelector(uniqueBody))
}

function ownSender(senderLabel, doc) {
  if (currentUser.test(senderLabel)) return true
  const account = doc.querySelector(profile)
  const accountName = account?.getAttribute('aria-label').replace(/^account manager for\s+/i, '').trim()
  return !!accountName && accountName.toLowerCase() === senderLabel.toLowerCase()
}

export const outlook = {
  body: '[aria-label="Message body" i],' + uniqueBody,
  card: [card, conversation, readingPane].join(','),
  usable(url) {
    return readView.test(url.pathname)
  },
  contextChanged(records) {
    return records.some(record => {
      const target = record.target.nodeType === 1 ? record.target : record.target.parentElement
      if (target?.closest(readingPane)) return false
      if (record.type === 'attributes' && !['aria-current', 'aria-selected', 'aria-label'].includes(record.attributeName))
        return false
      return target?.closest(folderContext) ||
        [...record.addedNodes, ...record.removedNodes].some(node =>
          node.matches?.(folderContext) || node.querySelector?.(folderContext))
    })
  },
  diagnose(doc, url) {
    return {
      mailboxRoot: mailboxRoot.test(url.pathname),
      inboxView: isInboxView(doc, url),
      readingPanes: doc.querySelectorAll(readingPane).length,
      messageFrames: doc.querySelectorAll(':is(' + this.body + ') iframe').length,
    }
  },
  accepts(body, url) {
    const pane = body.closest(readingPane)
    if (!pane || body.parentElement.closest(this.body)) return false
    const item = body.closest(card) || pane
    // A header shared by multiple bodies cannot establish direction for one message.
    if (
      [...item.querySelectorAll(this.body)].filter(
        (b) => !b.parentElement.closest(this.body) && (b.closest(card) || pane) === item,
      ).length !== 1
    )
      return false
    const headers = [...item.querySelectorAll([fromHeader, toHeader].join(','))]
      .filter((h) => !h.closest(this.body) && (h.closest(card) || pane) === item)
    const recipients = headers.filter((h) => h.matches(toHeader))
    const recipientLabels = recipients.map(h => label(h).replace(/^to:\s*/i, ''))
    const toMe = recipientLabels.some(value => currentUser.test(value))
    const sender = headers.find((h) => h.matches(fromHeader))
    const senderLabel = sender ? label(sender).replace(/^from:\s*/i, '') : ''
    const fromMe = senderLabel && ownSender(senderLabel, body.ownerDocument)
    if (toMe && sender && !fromMe) return true
    if (fromMe && !toMe) return false

    // Recipient names and counts can change as the header loads. Use Inbox and
    // a single read-only message when the header cannot establish direction.
    return isSingleReadMessage(body, pane) && isInboxView(body.ownerDocument, url)
  },
  messageId(body) {
    const item = body.closest(card)
    return itemId(item)
  },
}
