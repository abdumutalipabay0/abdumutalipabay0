const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { gallery, pollen, mergedPRs } = require('./source.cjs')
const { refresh, updateAlt } = require('./refresh.cjs')

test('counts trials even when a robot falls and excludes unlisted robots', () => {
  const data = {
    'gallery/order.txt': 'cat\ndog\n',
    'skills/itwalks/scripts/itwalks_core/rules.py': 'EXAM = dict(worlds=120, seconds=10.0)',
    'gallery/cat/about.json': '{"servos":"8 MG90S","worlds":120}',
    'gallery/dog/about.json': '{"servos":"12 MG90S","worlds":99}',
    'gallery/other/about.json': '{"servos":"1 SG90","worlds":55}',
  }
  const read = (k) => data[k]
  assert.deepEqual(gallery(read), { robots: 2, servos: 20, simulations: 240 })
  data['gallery/order.txt'] = 'cat cat'
  assert.throws(() => gallery(read), /Invalid gallery list/)
  data['gallery/order.txt'] = 'cat'
  data['gallery/cat/about.json'] = '{}'
  assert.throws(() => gallery(read), /Invalid results/)
})
test('counts distinct collection days and taxa including quoted names', () => {
  assert.deepEqual(pollen('date,taxon\n2026-01-01,"A, B"\n2026-01-01,C\n2026-01-02,C\n'), {
    days: 2,
    taxa: 2,
  })
  assert.throws(() => pollen('date,taxon\n'))
  assert.throws(() => pollen('date,taxon\n2026-01-03,\n'))
})
test('rejects partial counts and broken profile markup', () => {
  assert.equal(mergedPRs({ total_count: 42, incomplete_results: false }), 42)
  assert.throws(() => mergedPRs({ total_count: 1, incomplete_results: true }))
  assert.throws(() => mergedPRs({ total_count: 0, incomplete_results: false }))
  assert.throws(() => updateAlt('unrelated markdown', {}))
})
test('all six counters update in both formats, isolated changes stay isolated, repeat is a no-op', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'panels-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const file = path.join(tmp, 'README.md')
  fs.mkdirSync(path.join(tmp, 'readme-assets'))
  fs.copyFileSync(path.resolve(__dirname, '../README.md'), file)
  const a = { robots: 7, servos: 72, simulations: 700, merged: 28, days: 247, taxa: 48 }
  const b = { robots: 10, servos: 111, simulations: 1000, merged: 123, days: 1024, taxa: 115 }
  refresh(a, tmp)
  assert.equal(refresh(b, tmp).length, 7)
  const readme = fs.readFileSync(file, 'utf8')
  assert.match(readme, /10 simulated robots, 111 servos, 1000 simulation runs/)
  assert.match(readme, /123 merged pull requests/)
  assert.match(readme, /1024 days, 115 taxa/)
  assert.deepEqual(refresh(b, tmp), [])
  assert.deepEqual(refresh({ ...b, merged: 124 }, tmp), ['soup.gif', 'soup.png', 'README.md'])
  const lastGood = fs.readFileSync(file, 'utf8')
  assert.throws(() => refresh({ ...a, taxa: 0 }, tmp))
  assert.equal(fs.readFileSync(file, 'utf8'), lastGood)
  assert.deepEqual(refresh({ ...b, merged: 124 }, tmp), [])
})
