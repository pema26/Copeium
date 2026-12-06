import React, { useEffect, useState } from 'react'
import { notificationPermission } from '../storage/notifications.js'
import { Toggle } from './shared.jsx'

export function AchievementNotifications() {
  const [enabled, setEnabled] = useState(false)
  const [feedback, setFeedback] = useState('')
  useEffect(() => {
    let mounted = true
    function refresh() {
      chrome.permissions.contains(notificationPermission).then(granted => {
        if (mounted) setEnabled(granted)
      }).catch(() => {
        if (mounted) setFeedback('Could not check desktop notifications.')
      })
    }
    chrome.permissions.onAdded.addListener(refresh)
    chrome.permissions.onRemoved.addListener(refresh)
    refresh()
    return () => {
      mounted = false
      chrome.permissions.onAdded.removeListener(refresh)
      chrome.permissions.onRemoved.removeListener(refresh)
    }
  }, [])
  async function toggle(value) {
    setFeedback('')
    try {
      if (value) await chrome.permissions.request(notificationPermission)
      else await chrome.permissions.remove(notificationPermission)
      const granted = await chrome.permissions.contains(notificationPermission)
      setEnabled(granted)
      if (value !== granted) setFeedback('Chrome did not change the notification permission.')
    } catch {
      setFeedback('Could not change desktop notifications.')
    }
  }
  return (
    <>
      <Toggle label="Desktop achievement notifications" value={enabled} onChange={toggle} />
      {feedback && <p role="status">{feedback}</p>}
    </>
  )
}
