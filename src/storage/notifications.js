import { milestones } from './activity.js'

export const notificationPermission = { permissions: ['notifications'] }

function showNotification(title, message) {
  return chrome.notifications.create({ type: 'basic', iconUrl: 'icons/128.png', title, message })
}

export async function notifyNewAchievements(before, after) {
  const unlocked = milestones.filter(([, key, goal]) => before[key] < goal && after[key] >= goal)
  if (unlocked.length && await chrome.permissions.contains(notificationPermission)) {
    await Promise.all(unlocked.map(([name]) => showNotification('Copeium achievement unlocked', name)))
  }
}
