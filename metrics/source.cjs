const { execFileSync } = require('node:child_process')
const assert = require('node:assert/strict')
const { parse } = require('csv-parse/sync')

const owner = 'abdumutalipabay0'
const itwalks = 'repos/' + owner + '/itwalks'
const raw = ['-H', 'Accept: application/vnd.github.raw+json']
function get(path, ...options) {
  return execFileSync('gh', ['api', '--hostname', 'github.com', path, ...options], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 30000,
  })
}

// Read all gallery inputs from one Git tree, even across a concurrent push.
function readGallery() {
  const tree = JSON.parse(get(itwalks + '/git/trees/HEAD?recursive=1'))
  assert.equal(tree.truncated, false, 'Incomplete itwalks tree')
  const hashes = new Map(tree.tree.filter((x) => x.type === 'blob').map((x) => [x.path, x.sha]))
  return gallery((path) => {
    const hash = hashes.get(path)
    assert.ok(hash, 'Missing gallery file: ' + path)
    return get(itwalks + '/git/blobs/' + hash, ...raw)
  })
}

function gallery(read) {
  const names = read('gallery/order.txt').trim().split(/\s+/)
  assert(
    names.every((n) => /^[a-zA-Z0-9_-]+$/.test(n)) && new Set(names).size === names.length,
    'Invalid gallery list',
  )
  // about.worlds counts successful walks. EXAM specifies the number attempted.
  const config = read('skills/itwalks/scripts/itwalks_core/rules.py')
  const trials = Number(config.match(/^EXAM\s*=\s*dict\(\s*worlds\s*=\s*(\d+)\s*,/m)?.[1])
  assert(Number.isSafeInteger(trials) && trials > 0, 'Missing itwalks exam size')
  let servos = 0
  for (const name of names) {
    const info = JSON.parse(read('gallery/' + name + '/about.json'))
    const count = Number(/^(\d+)(?:\s|$)/.exec(info.servos)?.[1])
    assert(
      count > 0 && Number.isInteger(info.worlds) && info.worlds >= 0 && info.worlds <= trials,
      'Invalid results for ' + name,
    )
    servos += count
  }
  return { robots: names.length, servos, simulations: names.length * trials }
}

function pollen(csv) {
  const days = new Set(),
    taxa = new Set()
  for (const row of parse(csv, { columns: true, bom: true, skip_empty_lines: true, trim: true })) {
    assert(/^\d{4}-\d\d-\d\d$/.test(row.date) && row.taxon?.trim(), 'Invalid pollen record')
    days.add(row.date)
    taxa.add(row.taxon.trim())
  }
  assert(days.size && taxa.size, 'No pollen records')
  return { days: days.size, taxa: taxa.size }
}

function mergedPRs(result) {
  assert(
    result.incomplete_results === false && Number.isSafeInteger(result.total_count) && result.total_count > 0,
    'Incomplete Soup search',
  )
  return result.total_count
}

function collect() {
  const query = 'repo:MakazhanAlpamys/Soup is:pr is:merged author:' + owner
  const merged = mergedPRs(
    JSON.parse(get('search/issues', '-X', 'GET', '-f', 'q=' + query, '-F', 'per_page=1')),
  )
  const csv = get('repos/' + owner + '/Ayqyn/contents/data/almaty_trap_clean.csv', ...raw)
  return { ...readGallery(), merged, ...pollen(csv) }
}

module.exports = { collect, gallery, pollen, mergedPRs }
if (require.main === module) console.log(JSON.stringify(collect()))
