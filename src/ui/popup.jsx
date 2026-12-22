import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Brand, DemoLink, Setup, Toggle, usePreferences } from './shared.jsx'
import { Community, RewriteSuggestionLink } from './Community.jsx'
import { explainDiagnostics, safeDiagnostics } from './diagnostics.js'

const recovery = {
  enable: { label: 'Enable Copeium', patch: { enabled: true } },
  sanity: { label: 'Switch to Sanity Mode', patch: { mode: 'sanity' } },
  original: { label: 'Switch to Original Mode', patch: { mode: 'original' } },
}

function Popup() {
  const { prefs, change, error } = usePreferences()
  const [diagnostics, setDiagnostics] = useState(null)
  const [checking, setChecking] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const [setupRequested, setSetupRequested] = useState(false)
  const diagnosticText = diagnostics && JSON.stringify(diagnostics, null, 2)
  const explanation = diagnostics && explainDiagnostics(diagnostics)
  const action = explanation && recovery[explanation.action]
  function updateReading(patch) {
    setDiagnostics(null)
    setCopyStatus('')
    return change(patch)
  }
  async function checkTab() {
    setChecking(true)
    setDiagnostics(null)
    setCopyStatus('')
    const version = chrome.runtime.getManifest().version
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      const result = await chrome.tabs.sendMessage(tab?.id, { type: 'diagnose' }, { frameId: 0 })
      setDiagnostics(safeDiagnostics(version, result))
    } catch {
      setDiagnostics(safeDiagnostics(version))
    } finally {
      setChecking(false)
    }
  }
  async function copyDiagnostics() {
    try {
      await navigator.clipboard.writeText(diagnosticText)
      setCopyStatus('Diagnostics copied.')
    } catch {
      setCopyStatus('Clipboard unavailable. Select and copy the report below.')
    }
  }
  return (
    <main className="popup">
      <Brand />
      {prefs && !prefs.mailAccess && <Setup prefs={prefs} change={patch => {
        setSetupRequested(true)
        return change(patch)
      }} />}
      {prefs?.mailAccess && (
        <>
          <section>
            <Toggle
              label="Extension enabled"
              value={prefs.enabled}
              onChange={(enabled) => updateReading({ enabled })}
            />
            {setupRequested && <p className="ready-guide">Open a received rejection in Gmail or Outlook Web. Refresh any mailbox tab you already had open.</p>}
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
                    onChange={() => updateReading({ mode })}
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
          {diagnostics && (
            <div className="diagnostic-report">
              <p role="status">{explanation.message}</p>
              {action && <button onClick={() => updateReading(action.patch)}>{action.label}</button>}
              {explanation.action === 'suggest' && <RewriteSuggestionLink />}
              <details>
                <summary>Diagnostic details</summary>
                <p id="diagnostic-copy-help">Copies the version, mail site, extension settings and check results. The report excludes message text and identifiers.</p>
                <button onClick={copyDiagnostics} aria-describedby="diagnostic-copy-help">Copy safe diagnostics</button>
                <div role="status">{copyStatus}</div>
                <pre className="diagnostics" aria-label="Diagnostic report" tabIndex={0}>{diagnosticText}</pre>
              </details>
            </div>
          )}
          <p className="sample-link"><DemoLink /></p>
        </>
      )}
      <Community compact />
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
createRoot(document.getElementById('root')).render(<Popup />)
