const card = '.adn[data-message-id],.adn[data-legacy-message-id]'
const header = '.gE'
const inbox = /^#inbox(?:\/|$)/i
const addressOf = (element) => element.getAttribute('email')?.trim().toLowerCase()
const isMe = (element) => /^me$/i.test(element.textContent.trim())

export const gmail = {
  body: '.ii.gt .a3s',
  card,
  usable(url) {
    return (
      /^\/mail\/(?:u\/\d+\/)?/.test(url.pathname) &&
      !/^#(?:drafts?|sent|scheduled|chat|spaces|settings)(?:\/|$)/i.test(
        url.hash,
      )
    )
  },
  accepts(body, url) {
    const item = body.closest(card)
    if (
      !item?.closest('[role="main"]') ||
      body.parentElement.closest(this.body)
    )
      return false
    const head = [...item.querySelectorAll(header)].find(
      (h) => !h.closest(this.body) && h.closest(card) === item,
    )
    const sender = head?.querySelector('.gD[email]')
    if (!sender) return false
    const from = addressOf(sender)
    if (!from) return false
    const recipients = [...head.querySelectorAll('.g2:not(.gD)')].filter(isMe)
    // Gmail can present one card for both copies of mail sent to yourself.
    if (inbox.test(url.hash) && recipients.some((to) => addressOf(to) === from))
      return true
    return !isMe(sender) && recipients.some((to) => addressOf(to) !== from)
  },
  messageId(body) {
    const item = body.closest(card)
    return item?.dataset.legacyMessageId || item?.dataset.messageId || ''
  },
}
