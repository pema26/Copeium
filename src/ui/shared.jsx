import React, { useEffect, useState } from 'react'
import { readingPreferences } from '../storage/appearance.js'
import orbitLogo from './copeium-orbit.webp'
import './style.css'

export function usePreferences(normalize = readingPreferences) {
  const [prefs, set] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let revision = 0
    let mounted = true
    function changed(changes, area) {
      if (area === 'local' && changes.prefs) {
        revision++
        set(normalize(changes.prefs.newValue))
      }
    }
    chrome.storage.onChanged.addListener(changed)
    chrome.storage.local
      .get('prefs')
      .then((result) => {
        if (mounted && !revision) set(normalize(result.prefs))
      })
      .catch((e) => setError(e.message))
    return () => {
      mounted = false
      chrome.storage.onChanged.removeListener(changed)
    }
  }, [normalize])
  async function change(patch) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'preferences',
        patch,
      })
      if (!response?.ok)
        throw new Error(response?.error || 'Could not save settings.')
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }
  return { prefs, change, error }
}
export function Brand() {
  return (
    <header className="brand">
      <h1><img src={orbitLogo} alt="Copeium" width="640" height="242" /></h1>
    </header>
  )
}
export function DemoLink() {
  return <a href="demo.html" target="_blank" rel="noopener">Try a sample rejection</a>
}

export function Setup({ prefs, change }) {
  const [achievements, setAchievements] = useState(prefs.achievements)
  return (
    <section className="setup">
      <h2>Set up Copeium</h2>
      <p>Give familiar rejection emails a humorous rewrite in Gmail and Outlook Web.</p>
      <p><DemoLink /></p>
      <p>To recognise received rejections, Copeium reads displayed email text and sender and recipient cues. It processes this on your device and leaves the original mailbox copy intact.</p>
      <Toggle label="Track achievements" value={achievements} onChange={setAchievements} />
      <small>Achievements save counts and message fingerprints on this device so each rejection counts once.</small>
      <br />
      <button onClick={() => change({ mailAccess: true, enabled: true, achievements })}>
        Agree and enable Copeium
      </button>
    </section>
  )
}
export function Toggle({ label, value, onChange }) {
  return (
    <label className="row">
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}
