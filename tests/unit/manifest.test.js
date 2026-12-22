import { expect, test } from 'vitest'
import manifest from '../../public/manifest.json'
import pkg from '../../package.json'
import lockfile from '../../package-lock.json'
test('limits the extension to storage and explicit HTTPS mail paths', () => {
  expect(manifest.manifest_version).toBe(3)
  expect(manifest.name).toBe('Copeium')
  expect(manifest.version).toBe('1.1.0')
  expect(manifest.version_name).toBe(manifest.version)
  expect([pkg.version, lockfile.version, lockfile.packages[''].version]).toEqual(
    Array(3).fill(manifest.version),
  )
  expect(manifest.permissions).toEqual(['storage'])
  expect(manifest.optional_permissions).toEqual(['notifications'])
  expect(manifest.content_scripts[0].matches).toEqual([
    'https://mail.google.com/mail/*',
    'https://outlook.live.com/mail/*',
    'https://outlook.office.com/mail/*',
    'https://outlook.office365.com/mail/*',
    'https://outlook.cloud.microsoft/mail/*',
  ])
})
