import React, { useEffect, useState } from 'react'
import { blankActivity, milestones } from '../storage/activity.js'
import { Toggle } from './shared.jsx'
import { AchievementNotifications } from './AchievementNotifications.jsx'

export function Activity({ prefs, change, send }) {
  const [state, setState] = useState({})
  const [confirm, setConfirm] = useState(false)
  useEffect(() => {
    let revision = 0
    let active = true
    const keys = ['statistics', 'achievements']
    async function read() {
      const version = ++revision
      const data = await chrome.storage.local.get(keys)
      if (active && version === revision) setState(data)
    }
    const listen = (changes, area) => {
      if (area === 'local' && keys.some((k) => k in changes)) read()
    }
    chrome.storage.onChanged.addListener(listen)
    read()
    return () => {
      active = false
      chrome.storage.onChanged.removeListener(listen)
    }
  }, [])
  const stats = state.statistics || blankActivity()
  const achievements = state.achievements || blankActivity()
  return (
    <section>
      <h2>Local activity</h2>
      <p>
        Open a received recruitment rejection in Sanity Mode to count it. Each switch
        keeps its own totals. A message needs a stable ID and counts once, along with
        the phrases Copeium rewrites on that first counted view.
      </p>
      <Toggle
        label="Record statistics"
        value={prefs.statistics}
        onChange={(statistics) => change({ statistics })}
      />
      {prefs.statistics && (
        <dl>
          {[
            ['Distinct rejections', stats.rejections],
            ['Phrases on first view', stats.phrases],
            ['Sanity Mode activations', stats.sanity],
            ['Original Mode activations', stats.original],
          ].map(([label, n]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
      )}
      <Toggle
        label="Track achievements"
        value={prefs.achievements}
        onChange={(achievements) => change({ achievements })}
      />
      {prefs.achievements && (
        <ul className="awards">
          {milestones.map(([name, key, goal]) => (
            <li key={name}>
              <b>{name}</b>
              <small>
                {achievements[key] >= goal
                  ? 'Unlocked'
                  : Math.min(achievements[key], goal) +
                    ' / ' +
                    goal +
                    ' ' +
                    {
                      rejections: 'distinct rejections',
                      phrases: 'transformed phrases',
                      original: 'Original Mode activation',
                    }[key]}
              </small>
            </li>
          ))}
        </ul>
      )}
      <AchievementNotifications />
      {Math.max(stats.rejections, achievements.rejections) >= 8192 && (
        <p>
          Local tracking capacity reached. Existing counts are retained until
          reset.
        </p>
      )}
      <button onClick={() => setConfirm(true)}>Reset activity…</button>
      {confirm && (
        <div className="panel">
          <p>
            Erase all counters, achievements and remembered message
            fingerprints?
          </p>
          <button
            onClick={async () => {
              if (await send({ type: 'resetActivity' })) setConfirm(false)
            }}
          >
            Erase activity
          </button>{' '}
          <button onClick={() => setConfirm(false)}>Cancel</button>
        </div>
      )}
    </section>
  )
}
