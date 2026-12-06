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
export function Setup({ prefs, change }) {
  const [achievements, setAchievements] = useState(prefs.achievements)
  return (
    <section className="setup">
      <h2>Set up Copeium</h2>
      <p>Copeium reads displayed message text and sender and recipient cues to rewrite received rejections in this browser.</p>
      <p>Achievements save local counts and keyed message fingerprints to count each rejection once. Copeium keeps this processing on this device.</p>
      <Toggle label="Track achievements" value={achievements} onChange={setAchievements} />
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
