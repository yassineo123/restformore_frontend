import test from 'node:test'
import assert from 'node:assert/strict'
import { appSelectionLabel, formatAppUsage, matchAppSelection, sortDeviceApps } from '../src/shared/models/deviceApps.ts'

const apps = [
  { id: 'com.video', name: 'Video', usageMs: 120000 },
  { id: 'com.browser', name: 'Browser', usageMs: 240000 },
  { id: 'com.agenda', name: 'Agenda', usageMs: 0 },
]

test('gebruikstoegang sorteert op gebruik; zonder toestemming blijft de lijst alfabetisch', () => {
  assert.deepEqual(sortDeviceApps(apps, true).map(app => app.id), ['com.browser', 'com.video', 'com.agenda'])
  assert.deepEqual(sortDeviceApps(apps, false).map(app => app.id), ['com.agenda', 'com.browser', 'com.video'])
  assert.equal(apps[0].id, 'com.video')
})

test('apps met gelijk gebruik krijgen een voorspelbare alfabetische volgorde', () => {
  assert.deepEqual(sortDeviceApps(apps.map(app => ({ ...app, usageMs: 0 })), true).map(app => app.name), ['Agenda', 'Browser', 'Video'])
})

test('bestaande selecties gebruiken pakket-ID’s en laten verwijderde apps weg', () => {
  assert.deepEqual(matchAppSelection(['Video', 'com.video', 'com.browser', 'Verwijderd'], apps), ['com.video', 'com.browser'])
  assert.deepEqual(matchAppSelection(['com.video'], [...apps, { id: 'other', name: 'com.video', usageMs: 0 }]), ['com.video'])
})

test('selectieoverzicht toont aantallen zonder pakketnamen of afgeschermde iOS-tokens', () => {
  assert.equal(appSelectionLabel([]), 'Geen apps geselecteerd')
  assert.equal(appSelectionLabel(['com.video']), '1 app geselecteerd')
  assert.equal(appSelectionLabel(['ios-app:secret', 'ios-category:secret', 'ios-domain:secret']), '1 app, 1 categorie, 1 website geselecteerd')
})

test('gebruiksduur toont ook korte sessies en hele uren begrijpelijk', () => {
  assert.equal(formatAppUsage(0), 'Niet gebruikt')
  assert.equal(formatAppUsage(1000), 'Minder dan 1 min')
  assert.equal(formatAppUsage(120000), '2 min')
  assert.equal(formatAppUsage(3600000), '1 u')
  assert.equal(formatAppUsage(3660000), '1 u 1 min')
})
