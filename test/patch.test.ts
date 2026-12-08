/**
 * The plugin's own `cordis.patch.yml` is part of the shipped artifact and is
 * parsed by the host loader, not by any test — which is exactly how a bad
 * indentation survived until a real `dsh plugin add` install refused to boot:
 *
 *   dsh: failed to parse overlay …/cordis.patch.yml: YAMLException:
 *        bad indentation of a mapping entry (38:21)
 *
 * These tests parse the file for real and cross-check it against the resolved
 * defaults, so a syntax error or a typo'd config key fails here instead of at
 * install time.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { load as loadYaml } from 'js-yaml'
import { resolveConfig } from '../dist/config.js'
import pkg from '../package.json' with { type: 'json' }

const PATCH = path.join(import.meta.dirname, '..', 'cordis.patch.yml')

interface PatchEntry {
    insert?: { id?: string; name?: string; config?: Record<string, unknown> }[]
    config?: { id?: string; config?: Record<string, unknown> }[]
}

function loadPatch(): PatchEntry[] {
    const parsed = loadYaml(fs.readFileSync(PATCH, 'utf8'))
    assert.ok(Array.isArray(parsed), 'the patch must be a top-level list')
    return parsed as PatchEntry[]
}

test('the shipped patch file parses as YAML with the expected shape', () => {
    const entries = loadPatch()
    // A key that falls out of the `insert:` item (a stray indentation level) is
    // silently ignored by the loader — exactly how `semantic:` and
    // `consolidate.usageRetentionDays` once stopped being shipped defaults.
    for (const entry of entries) {
        const stray = Object.keys(entry).filter((key) => key !== 'insert' && key !== 'config')
        assert.deepEqual(stray, [], `patch entry has keys outside insert/config: ${stray.join(', ')}`)
    }
    const insert = entries.flatMap((entry) => entry.insert ?? [])
    const memory = insert.find((row) => row.id === 'memory')
    assert.ok(memory, 'the patch must insert the `memory` entry')
    assert.equal(memory.name, pkg.name, 'the entry names this package')
    assert.ok(memory.config !== undefined, 'the entry ships its defaults')

    // no duplicate ids across insert and config blocks (the loader rejects them)
    const ids = [...insert.map((row) => row.id), ...entries.flatMap((entry) => (entry.config ?? []).map((row) => row.id))]
    assert.equal(new Set(ids).size, ids.length, `duplicate loader ids in the patch: ${ids.join(', ')}`)

    // the package must mount itself, or a profile that adds it loads nothing
    assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
})

test('every configured key exists in the resolved config (no typos shipped)', () => {
    const memory = loadPatch().flatMap((entry) => entry.insert ?? []).find((row) => row.id === 'memory')
    const config = (memory?.config ?? {}) as Record<string, unknown>
    const defaults = resolveConfig({}) as unknown as Record<string, unknown>

    const walk = (shipped: unknown, known: unknown, trail: string): void => {
        assert.ok(known !== undefined, `the patch sets \`${trail}\`, which the config does not define`)
        if (shipped === null || typeof shipped !== 'object' || Array.isArray(shipped)) return
        const target = known as Record<string, unknown>
        for (const [key, value] of Object.entries(shipped as Record<string, unknown>)) {
            assert.ok(
                Object.hasOwn(target, key),
                `the patch sets \`${trail}${key}\`, which the config does not define (typo?)`,
            )
            walk(value, target[key], `${trail}${key}.`)
        }
    }
    walk(config, defaults, '')

    // and the shipped defaults must survive resolution unchanged
    const resolved = resolveConfig({})
    assert.equal(config['prompt'] !== undefined ? resolved.prompt.protocol.budgetTokens : undefined, 240)
    assert.equal(resolved.prompt.indexSummary.profileBudgetTokens, 200, 'L5 budget is shipped')
    assert.equal(resolved.recall.sessionToolBudgetTokens, 20_000, 'session tool budget is shipped')
    assert.equal(resolved.consolidate.usageRetentionDays, 180, 'usage retention is shipped')
    assert.equal(resolved.semantic.foreignModelGraceDays, 30, 'foreign-model grace is shipped')
    assert.equal(resolved.sqlite.maxOpenRoots, 4, 'store LRU bound is shipped')
    // Auto-commit is opt-in: the shipped patch must not switch it on, and the
    // resolved default must agree with the file (they are edited in two places).
    assert.equal((config['git'] as Record<string, unknown> | undefined)?.['enabled'], false, 'the patch ships git.enabled: false')
    assert.equal(resolved.git.enabled, false, 'resolveConfig({}) agrees with the shipped default')
    assert.equal(resolved.git.autoCommit, 'task-end', 'autoCommit keeps its second-switch default')
})

test('every knob the patch promises is actually read outside config.ts (no dead settings)', () => {
    // A setting can be documented in `cordis.patch.yml`, resolved in config.ts,
    // and still never reach the code that is supposed to honour it: both
    // `learn.promoteAfterRecalls` and `learn.promoteMinSuccessRatio` were declared,
    // documented and *ignored* (the consolidation call sites passed no options, so
    // the hard-coded defaults won no matter what the user configured).
    const root = path.join(import.meta.dirname, '..', 'src')
    const files: string[] = []
    const walk = (dir: string): void => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name)
            if (entry.isDirectory()) walk(full)
            else if (entry.name.endsWith('.ts')) files.push(full)
        }
    }
    walk(root)
    const readers = files.filter((file) => path.basename(file) !== 'config.ts')

    const knobs = [
        'promoteAfterRecalls',
        'promoteMinSuccessRatio',
        'bulkForgetLimit',
        'autoFreezeBaseline',
        'proposeFreezeAfterTasks',
        'lockTimeoutMs',
        'usageRetentionDays',
        'foreignModelGraceDays',
        'sessionToolBudgetTokens',
        'autoFreezeMinSuccessRate',
        'autoFreezeMaxRework',
        'autoRepairUnhealthyBaseline',
    ]
    for (const knob of knobs) {
        const hits = readers.filter((file) => fs.readFileSync(file, 'utf8').includes(knob))
        assert.ok(
            hits.length > 0,
            `\`${knob}\` is shipped in the patch and resolved in config, but no module outside config.ts reads it`,
        )
    }
})

/** Does `anchor` admit `version`? Supports exactly the two forms this package
 *  uses: an exact version, or `>=<low> <<high>`. Deliberately tiny — pulling in
 *  semver for two shapes would add a dependency to test a manifest field. */
function admits(anchor: string, version: string): boolean {
    const range = /^>=\s*(\S+)\s+<\s*(\S+)$/.exec(anchor.trim())
    if (range === null) return anchor.trim() === version
    const low = range[1] as string
    const high = range[2] as string
    return compareVersions(version, low) >= 0 && compareVersions(version, high) < 0
}

/** Numeric major.minor.patch compare; a prerelease sorts BELOW its release, and
 *  two prereleases compare lexically (enough for `rc.N`). */
function compareVersions(a: string, b: string): number {
    const split = (v: string) => {
        const [core, pre] = v.split('-', 2)
        const nums = (core ?? '').split('.').map((n) => Number(n) || 0)
        return { nums, pre: pre ?? '' }
    }
    const x = split(a)
    const y = split(b)
    for (let i = 0; i < 3; i += 1) {
        const d = (x.nums[i] ?? 0) - (y.nums[i] ?? 0)
        if (d !== 0) return d < 0 ? -1 : 1
    }
    if (x.pre === y.pre) return 0
    if (x.pre === '') return 1
    if (y.pre === '') return -1
    return x.pre < y.pre ? -1 : 1
}

test('the declared ranges cover the 0.2.2 line without admitting the next one', () => {
    // The upper bound is what keeps a host the plugin was NOT verified against
    // from silently loading it. "Support the whole 0.2.2 line" therefore means
    // admitting 0.2.2-rc.* and 0.2.2, and refusing 0.2.3.
    const dshPeer = (pkg.peerDependencies as Record<string, string>)['@deepseek-ai/dsh-tools'] as string
    for (const version of ['0.2.0-rc.2', '0.2.1', '0.2.1-rc.5', '0.2.2-rc.1', '0.2.2']) {
        assert.ok(admits(dshPeer, version), `${dshPeer} must admit ${version}`)
    }
    for (const version of ['0.2.3-rc.1', '0.2.3', '0.3.0']) {
        assert.ok(!admits(dshPeer, version), `${dshPeer} must NOT admit ${version}`)
    }
    // cordis: 0.2.0/0.2.1 hosts run 4.0.4, 0.2.2 hosts run 4.1.0.
    const cordisPeer = (pkg.peerDependencies as Record<string, string>)['@deepseek-ai/cordis'] as string
    assert.ok(admits(cordisPeer, '4.0.4'), `${cordisPeer} must admit 4.0.4`)
    assert.ok(admits(cordisPeer, '4.1.0'), `${cordisPeer} must admit 4.1.0`)
    // The host compares with `includePrerelease`, so a plain `<4.2.0` would also
    // admit 4.2.0-rc.1. `-0` is the boundary that stops at the tested line.
    assert.ok(!admits(cordisPeer, '4.2.0-rc.1'), `${cordisPeer} must NOT admit 4.2.0-rc.1`)
    assert.ok(!admits(cordisPeer, '4.2.0'), `${cordisPeer} must NOT admit 4.2.0`)
})

test('peer anchors track the installed dsh runtime', async () => {
    // rc.2 added a hard peer gate: a bundle whose peers do not match the running
    // dsh is *skipped* at load time. Forgetting to bump these anchors after a dsh
    // upgrade therefore takes the plugin offline — the failure this test prevents.
    const runtime = JSON.parse(
        fs.readFileSync(path.join(import.meta.dirname, '..', 'node_modules', '@deepseek-ai', 'dsh-tools', 'package.json'), 'utf8'),
    ) as { version: string }
    const dshPackages = Object.keys(pkg.peerDependencies).filter((name) => name.startsWith('@deepseek-ai/dsh-'))
    assert.ok(dshPackages.length >= 4, 'the dsh peer set is declared')
    for (const name of dshPackages) {
        // The anchor may be an exact version OR a range. A range is what lets one
        // release serve several host versions (0.2.1 added this need), but it must
        // still ADMIT the installed runtime — otherwise the bundle is skipped at
        // load time, which is the failure this test exists to prevent.
        const anchor = (pkg.peerDependencies as Record<string, string>)[name] as string
        assert.ok(
            admits(anchor, runtime.version),
            `${name} (${anchor}) must admit the installed dsh runtime ${runtime.version}`,
        )
    }
    const dev = pkg.devDependencies as Record<string, string>
    for (const name of dshPackages) {
        assert.equal(dev[name], runtime.version, `${name} devDependency must match the runtime too`)
    }
    // version-agnostic: this file must not need an edit on every release
    assert.match(pkg.version, /^\d+\.\d+\.\d+(?:-[a-z0-9.]+)?$/, 'the package carries a real version')
})
