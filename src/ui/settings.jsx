import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Brand, DemoLink, Setup, usePreferences } from './shared.jsx'
import { Activity } from './Activity.jsx'
import { Dictionary } from './Dictionary.jsx'
import { Community } from './Community.jsx'
import { preferences } from '../storage/preferences.js'

function Settings() {
  const { prefs, change, error } = usePreferences(preferences)
  const [status, setStatus] = useState('')
  const [confirm, setConfirm] = useState(false)
  async function send(message) {
    try {
      const response = await chrome.runtime.sendMessage(message)
      if (!response?.ok)
        throw new Error(response?.error || 'Could not save settings.')
      setStatus(
        message.type === 'resetActivity'
          ? 'Activity erased.'
          : 'Settings saved.',
      )
      return true
    } catch (e) {
      setStatus(e.message)
      return false
    }
  }
  return (
    <main className="settings">
      <Brand />
      {prefs && !prefs.mailAccess && <Setup prefs={prefs} change={change} />}
      {prefs?.mailAccess && (
        <>
          <section>
            <h2>About Copeium</h2>
            <p>Sanity Mode gives familiar recruitment rejections a humorous rewrite in Gmail and Outlook Web. Original Mode restores the sender’s wording. The changes happen on this device.</p>
            <p><DemoLink /></p>
            <details>
              <summary>Limitations</summary>
              <ul>
                <li>Copeium rewrites eligible opened messages. Inbox previews, subjects and search use the sender’s original wording.</li>
                <li>Unfamiliar wording, ambiguous messages and some mailbox layouts may be skipped. Recognised instructions and deadlines are kept intact.</li>
                <li>Copeium runs on supported webmail in desktop Chrome. The standalone Outlook app and mobile mail apps are outside this release.</li>
                <li>A rejection needs a stable message ID to count towards activity. Some Outlook layouts omit that ID.</li>
              </ul>
            </details>
          </section>
          <Dictionary prefs={prefs} send={send} />
          <Activity prefs={prefs} change={change} send={send} />
          <section>
            <button onClick={() => setConfirm(true)}>
              Restore default settings…
            </button>
            {confirm && (
              <div className="panel">
                <p>
                  Restore the default mode and bundled dictionary, remove
                  custom rules and pause statistics? Your achievement preference
                  and saved activity are kept.
                </p>
                <button
                  onClick={async () => {
                    if (await send({ type: 'defaults' })) setConfirm(false)
                  }}
                >
                  Restore defaults
                </button>{' '}
                <button onClick={() => setConfirm(false)}>Cancel</button>
              </div>
            )}
          </section>
        </>
      )}
      <Community />
      <p role="status" className="status">
        {status}
      </p>
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
createRoot(document.getElementById('root')).render(<Settings />)
