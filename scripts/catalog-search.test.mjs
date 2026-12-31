import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../site/template.html', import.meta.url), 'utf8')
const declarations = source.slice(source.indexOf('function applySort()'), source.indexOf('const q = document.getElementById'))
function search(query, { activeCat = 'all', onlyNpm = false, onlyNew = false } = {}) {
  const cards = [
    ['alpha-team/task-board', '任务清单', { cat: 'ui', added: '2026-02-02', npm: '1' }],
    ['beta/Task_Board', 'C++ tools', { cat: 'tools', added: '2026-01-01' }],
    ['dev/notebook', 'Tools for task-board maintainers', { cat: 'ui', added: '2026-02-01' }],
  ]
  const hits = []
  const items = cards.map(([name, desc, dataset]) => ({
    textContent: name + ' ' + desc, dataset,
    querySelector: () => ({ textContent: name }),
    classList: { toggle: (_, hidden) => { if (!hidden) hits.push(name) } },
  }))
  const count = {}
  const scope = { items, query, activeCat, onlyNpm, onlyNew, cutoff: '2026-02-01', count, noresult: { style: {} }, syncUrl() {} }
  runInNewContext(declarations + '\napplyFilter()', scope)
  assert.equal(count.textContent, hits.length + ' / ' + items.length)
  return hits
}

test('spaced names match repository labels but not punctuation in descriptions', () => {
  assert.deepEqual(search('task board'), ['alpha-team/task-board', 'beta/Task_Board'])
  assert.deepEqual(search('alpha  team'), ['alpha-team/task-board'])
  assert.deepEqual(search('@alpha-team/task-board'), ['alpha-team/task-board'])
  assert.deepEqual(search('board task'), [])
})

test('literal text, empty searches and existing filters still work', () => {
  assert.deepEqual(search('task-board'), ['alpha-team/task-board', 'beta/Task_Board', 'dev/notebook'])
  assert.deepEqual(search('任务清单'), ['alpha-team/task-board'])
  assert.deepEqual(search('c++'), ['beta/Task_Board'])
  assert.deepEqual(search('_'), ['beta/Task_Board'])
  assert.equal(search('').length, 3)
  assert.deepEqual(search('task board', { onlyNpm: true }), ['alpha-team/task-board'])
  assert.deepEqual(search('task board', { activeCat: 'tools' }), ['beta/Task_Board'])
  assert.deepEqual(search('task board', { onlyNew: true }), ['alpha-team/task-board'])
})
