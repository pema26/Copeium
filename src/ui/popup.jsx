import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Brand, Setup, Toggle, usePreferences } from './shared.jsx'

function Popup() {
  const { prefs, change, error } = usePreferences()
  const [diagnostics, setDiagnostics] = useState(null)
  const [checking, setChecking] = useState(false)
  async function checkTab() {
    setChecking(true)
    setDiagnostics(null)
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      const result = await chrome.tabs.sendMessage(tab?.id, { type: 'diagnose' }, { frameId: 0 })
      if (!result?.version) throw new Error('No diagnostic response')
      setDiagnostics(JSON.stringify(result, null, 2))
    } catch {
      setDiagnostics('Copeium could not reach its mail script. Open Gmail or Outlook Web, check Copeium’s site access, and refresh the mail tab.')
    } finally {
      setChecking(false)
    }
  }
  return (
    <main className="popup">
      <Brand />
      {prefs && !prefs.mailAccess && <Setup prefs={prefs} change={change} />}
      {prefs?.mailAccess && (
        <>
          <section>
            <Toggle
              label="Extension enabled"
              value={prefs.enabled}
              onChange={(enabled) => change({ enabled })}
            />
          </section>
          <fieldset className="reading-mode" disabled={!prefs.enabled}>
            <legend>Reading mode</legend>
            <div className="modes">
              {['sanity', 'original'].map((mode) => (
                <label key={mode}>
                  <input
                    type="radio"
                    name="mode"
                    checked={mode === prefs.mode}
                    onChange={() => change({ mode })}
                  />
                  <span>
                    {mode === 'sanity' ? 'Sanity Mode' : 'Original Mode'}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <footer>
            <button onClick={checkTab} disabled={checking}>Check this tab</button>
            <button onClick={() => chrome.runtime.openOptionsPage()}>
              Settings ↗
            </button>
          </footer>
          {diagnostics && <pre className="diagnostics" aria-live="polite">{diagnostics}</pre>}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
createRoot(document.getElementById('root')).render(<Popup />)
