const limit = 8192
export const isTrackableMessageId = (id) => typeof id === 'string' && id.length > 0 && id.length <= 1024
export const milestones = [
  ['Welcome to the Job Market', 'rejections', 1],
  ['After Careful Consideration', 'rejections', 10],
  ['Unfortunately, Again', 'rejections', 25],
  ['Corporate Survivor', 'rejections', 50],
  ['Rejection Immunity', 'rejections', 100],
  ['Built Different', 'rejections', 250],
  ['Sanity Preserved', 'phrases', 100],
  ['Reality Check', 'original', 1],
]
export const blankActivity = () => ({
  seen: {},
  rejections: 0,
  phrases: 0,
  original: 0,
  sanity: 0,
})
export async function fingerprint(secret, host, id) {
  const key = await crypto.subtle.importKey(
    'raw',
    Uint8Array.from(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const bytes = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(host + '/' + id),
  )
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
}
export function recordSeen(activity, digest, count) {
  if (Object.hasOwn(activity.seen, digest) || activity.rejections >= limit)
    return false
  activity.seen[digest] = true
  activity.rejections++
  activity.phrases += count
  return true
}
export function enabledTrackers(prefs) {
  return ['statistics', 'achievements'].filter((key) => prefs[key])
}
