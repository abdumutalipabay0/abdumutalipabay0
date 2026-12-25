const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { render } = require('./art.cjs')
const { collect } = require('./source.cjs')

const cards = ['itwalks', 'soup', 'ayqyn']
function updateAlt(text, stats) {
  const { robots, servos, simulations, merged, days, taxa } = stats
  const substitutions = [
    [
      /itwalks · \d+ simulated robots, \d+ servos, \d+ simulation runs\./g,
      'itwalks · ' +
        robots +
        ' simulated robots, ' +
        servos +
        ' servos, ' +
        simulations +
        ' simulation runs.',
    ],
    [/Soup · \d+ merged pull requests/g, 'Soup · ' + merged + ' merged pull requests'],
    [/\d+ days, \d+ taxa\./g, days + ' days, ' + taxa + ' taxa.'],
  ]
  for (const [pattern, replacement] of substitutions) {
    assert.equal(text.match(pattern)?.length, 1, 'Expected one matching panel: ' + pattern)
    text = text.replace(pattern, replacement)
  }
  return text
}

function refresh(stats, dir = path.resolve(__dirname, '..')) {
  const file = path.join(dir, 'README.md')
  const original = fs.readFileSync(file, 'utf8')
  const readme = updateAlt(original, stats)
  // Finish all validation and rendering before writing any of the outputs.
  const panels = cards.map((name) => [name, render(name, stats)])
  const changed = []
  for (const [name, files] of panels) {
    for (const [ext, bytes] of Object.entries(files)) {
      const output = path.join(dir, 'readme-assets', name + '.' + ext)
      if (fs.existsSync(output) && fs.readFileSync(output).equals(bytes)) continue
      fs.writeFileSync(output, bytes)
      changed.push(path.basename(output))
    }
  }
  if (readme !== original) {
    fs.writeFileSync(file, readme)
    changed.push('README.md')
  }
  return changed
}

if (require.main === module) {
  const stats = collect()
  console.log(stats)
  const changed = refresh(stats)
  console.log(changed.length ? 'Updated ' + changed.join(', ') : 'Already current')
}
module.exports = { refresh, updateAlt }
