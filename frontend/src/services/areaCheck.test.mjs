import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { computeAreaCheckLocal, haversineKm } from './areaCheckEngine.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const cityModelPath = path.resolve(__dirname, '../data/cityModel.json')
const cityModel = JSON.parse(fs.readFileSync(cityModelPath, 'utf-8'))

test('Fixture 1: no overlapping events in Camp yields good verdict', () => {
  const result = computeAreaCheckLocal({
    lat: 15.862,
    lng: 74.491,
    start: '2027-03-15T10:00:00Z',
    end: '2027-03-15T12:00:00Z',
    purpose: 'study',
    radius_m: 2000,
    events: [],
    model: cityModel,
  })
  assert.equal(result.verdict, 'good')
  assert.equal(result.agents.events.nearby.length, 0)
  assert.equal(result.agents.traffic.level, 'low')
  assert.equal(result.alternatives.length, 3)
  assert.equal(result.data_quality.traffic, 'estimated')
  assert.equal(result.data_quality.noise, 'estimated')
  assert.equal(result.data_quality.aqi, 'seeded')
})

test('Fixture 2: overlapping large fest in Udyambag yields avoid & outside-radius alternatives', () => {
  const radiusM = 2000
  const fest = {
    event_id: 'E001',
    title: 'KLE Tech Fest 2025',
    category: 'college_fest',
    venue: 'KLE Technological University Campus',
    lat: 15.853,
    lng: 74.501,
    start: '2026-11-16T09:00:00Z',
    end: '2026-11-16T18:00:00Z',
    expected_attendance: 6000,
  }
  const result = computeAreaCheckLocal({
    lat: 15.853,
    lng: 74.501,
    start: '2026-11-16T11:00:00Z',
    end: '2026-11-16T13:00:00Z',
    purpose: 'study',
    radius_m: radiusM,
    events: [fest],
    model: cityModel,
  })
  assert.equal(result.verdict, 'avoid')
  assert.equal(result.agents.events.nearby.length, 1)
  assert.ok(result.agents.traffic.score >= 75)
  assert.ok(result.agents.environment.noise_db >= 85)
  assert.ok(result.alternatives.length > 0)
  for (const alt of result.alternatives) {
    assert.ok(haversineKm(alt.lat, alt.lng, fest.lat, fest.lng) * 1000 > radiusM)
  }
})

test('Fixture 3: medium overlapping workshop yields caution and skill matching counts peers', () => {
  const result = computeAreaCheckLocal({
    lat: 15.8415,
    lng: 74.5095,
    start: '2027-04-01T15:00:00Z',
    end: '2027-04-01T16:30:00Z',
    purpose: 'study',
    radius_m: 2000,
    skills: ['react', 'python'],
    events: [
      {
        event_id: 'T-MED',
        title: 'AI Hands-On Clinic',
        category: 'workshop',
        venue: 'Hindwadi Studio',
        lat: 15.8415,
        lng: 74.5095,
        start: '2027-04-01T14:00:00Z',
        end: '2027-04-01T17:00:00Z',
        expected_attendance: 320,
      },
    ],
    model: cityModel,
  })
  assert.equal(result.verdict, 'caution')
  assert.equal(result.agents.events.nearby.length, 1)
  assert.ok(result.agents.student.matching_peers_count >= 3)
})
