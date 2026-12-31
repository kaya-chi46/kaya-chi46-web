import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as functions from '../../.output/server/index.mjs'

const deployments = new Map([
  ['develop', ['develop', 'serverDevelop']],
  ['main', ['release', 'server']],
])
const deployment = deployments.get(process.env.GITHUB_REF_NAME)
assert.ok(deployment, 'Unexpected deployment branch')
const [target, name] = deployment
assert.equal(process.env.HOSTING_TARGET, target)
assert.equal(process.env.FIREBASE_FUNCTION_NAME, name)
assert.deepEqual(Object.keys(functions), [name])
assert.equal(functions[name].__endpoint?.platform, 'gcfv2')
assert.ok(functions[name].__endpoint.httpsTrigger)

const { hosting } = JSON.parse(readFileSync('firebase.json', 'utf8'))
const site = hosting.find((site) => site.target === target)
assert.deepEqual(site?.rewrites, [{ source: '**', function: name }])
console.log(`Verified hosting:${target} → functions:${name}`)
