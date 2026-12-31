import assert from "node:assert/strict"
import { test } from "node:test"
import {
  planSync,
  type LocalData,
  type RawItem,
  type SyncBase,
  type SyncRecord,
} from "../src/services/syncPlan.ts"

let revisions = 0

/** Stands in for the AppItem table, for one user. */
class Cloud {
  records = new Map<string, SyncRecord>()
}

/** Stands in for one browser. */
class Device {
  local: LocalData = {}
  base: SyncBase = {}
  readonly cloud: Cloud

  constructor(cloud: Cloud) {
    this.cloud = cloud
  }

  sync({ pushFails = false } = {}): number {
    const plan = planSync(
      this.local,
      this.base,
      [...this.cloud.records.values()],
      () => `r${++revisions}`,
    )
    this.local = plan.merged
    this.base = plan.base
    if (pushFails) return plan.pushes.length
    for (const { record, exists } of plan.pushes) {
      assert.equal(this.cloud.records.has(record.itemId), exists)
      this.cloud.records.set(record.itemId, record)
      if (record.payload === null) delete this.base[record.itemId]
      else this.base[record.itemId] = record
    }
    return plan.pushes.length
  }
}

const badge = (id: string, title = id): RawItem => ({ id, title })
const habit = (id: string, ...days: number[]): RawItem => ({
  id,
  name: id,
  completions: days.map(day => new Date(2026, 0, day, 12).toISOString()),
})
const ids = (items: RawItem[] | undefined) => items?.map(item => item.id)
const days = (item: RawItem) =>
  (item.completions as string[]).map(d => new Date(d).getDate()).sort()

function twoSyncedDevices(items: LocalData) {
  const cloud = new Cloud()
  const a = new Device(cloud)
  const b = new Device(cloud)
  a.local = items
  a.sync()
  b.sync()
  return { cloud, a, b }
}

test("a second device receives the items, and a repeat sync writes nothing", () => {
  const { a, b } = twoSyncedDevices({ badges: [badge("x"), badge("y")] })
  assert.deepEqual(b.local.badges, a.local.badges)
  assert.equal(a.sync(), 0)
  assert.equal(b.sync(), 0)
})

test("a deleted item does not come back from another device", () => {
  const { a, b } = twoSyncedDevices({ badges: [badge("x"), badge("y")] })
  a.local.badges = [badge("y")]
  a.sync()
  b.sync()
  a.sync()
  assert.deepEqual(ids(a.local.badges), ["y"])
  assert.deepEqual(ids(b.local.badges), ["y"])
})

test("a stale copy on a device without a sync base stays deleted", () => {
  const { cloud, a } = twoSyncedDevices({ badges: [badge("x")] })
  a.local.badges = []
  a.sync()
  const stale = new Device(cloud)
  stale.local = { badges: [badge("x")] }
  stale.sync()
  assert.deepEqual(stale.local.badges, [])
})

test("an edit beats a deletion made elsewhere", () => {
  const { a, b } = twoSyncedDevices({ badges: [badge("x")] })
  a.local.badges = []
  b.local.badges = [badge("x", "edited")]
  a.sync()
  b.sync()
  a.sync()
  assert.deepEqual(a.local.badges, [badge("x", "edited")])
})

test("missing stored data is restored, not treated as deleted", () => {
  const { cloud, a } = twoSyncedDevices({ badges: [badge("x")] })
  a.local = {}
  a.sync()
  assert.deepEqual(ids(a.local.badges), ["x"])
  assert.notEqual(cloud.records.get("x")?.payload, null)
})

test("habit completions from both devices are combined, removals included", () => {
  const { a, b } = twoSyncedDevices({ habits: [habit("h", 1, 2)] })
  a.local.habits = [habit("h", 1, 2, 3)]
  b.local.habits = [habit("h", 2, 4)]
  a.sync()
  b.sync()
  a.sync()
  assert.deepEqual(days(a.local.habits![0]), [2, 3, 4])
  assert.deepEqual(a.local.habits, b.local.habits)
})

test("the newer version of a story wins", () => {
  const story = (body: string, hour: number): RawItem => ({
    id: "s",
    title: "s",
    body,
    updatedAt: new Date(2026, 0, 1, hour).toISOString(),
  })
  const { a, b } = twoSyncedDevices({ stories: [story("first", 8)] })
  a.local.stories = [story("newer", 10)]
  b.local.stories = [story("older", 9)]
  a.sync()
  b.sync()
  assert.equal(b.local.stories![0].body, "newer")
})

test("reordering reaches other devices, and appending writes one record", () => {
  const { a, b } = twoSyncedDevices({ media: [badge("x"), badge("y")] })
  a.local.media = [badge("y"), badge("x")]
  a.sync()
  b.sync()
  assert.deepEqual(ids(b.local.media), ["y", "x"])
  b.local.media = [...b.local.media!, badge("z")]
  assert.equal(b.sync(), 1)
})

test("a failed push is retried by the next sync", () => {
  const { cloud, a } = twoSyncedDevices({ badges: [badge("x"), badge("y")] })
  a.local.badges = [badge("x", "edited"), badge("new")]
  assert.equal(a.sync({ pushFails: true }), 3)
  assert.equal(a.sync(), 3)
  assert.equal(cloud.records.get("y")?.payload, null)
  assert.deepEqual(a.local.badges, [badge("x", "edited"), badge("new")])
})
