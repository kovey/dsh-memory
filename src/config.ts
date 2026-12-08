/**
 * Configuration resolution (DESIGN §9.2).
 *
 * Defaults mirror the plugin's own `cordis.patch.yml`; a profile may override
 * any field by re-declaring the same loader id `memory` with a `config:` block.
 * Resolution is total: malformed input falls back to defaults rather than
 * throwing, so a bad profile edit can never break session startup.
 */
import type { Layer } from './store/types.js'

export interface MemoryConfig {
    enabled: boolean
    /** Plugin log file (home-expandable). Never stdout. */
    logFile: string
    /** Override for the dsh home used to locate the global memory root. */
    memoryHome?: string
    routing: {
        defaultScope: 'project' | 'global'
        /** Subagent sessions do not author memory by default (DESIGN §9.3). */
        subagentWrite: boolean
    }
    prompt: {
        protocol: { enabled: boolean; budgetTokens: number; order: number }
        indexSummary: {
            enabled: boolean
            budgetTokens: number
            maxTitles: number
            order: number
            /** L5 (preferences) budget inside the resident section. */
            profileBudgetTokens: number
        }
    }
    recall: {
        autoInject: boolean
        budgetTokens: number
        maxItems: number
        minScore: number
        layers: Layer[]
        /**
         * Cumulative budget for memory *tool* output in one session.
         *
         * Every read tool is individually capped, but a model can call them in a
         * loop and fill its own context one capped answer at a time.
         */
        sessionToolBudgetTokens: number
        /**
         * Characters of a lesson body kept in one injected hit.
         *
         * The rendered item is what `budgetTokens` pays for, so this is the knob
         * that decides how much of a lesson actually reaches the model: the real
         * corpus has 76% of records longer than the old hardcoded 220, which is
         * why the constant became a setting. 0 keeps only the title line.
         */
        maxBodyChars: number
        /**
         * Hard tier split for the pack (DESIGN §6.1). Both default to 0 = off,
         * which keeps the historical behaviour: one score-ordered list.
         *
         * `globalMinTokens` reserves a slice for lessons from the *global* root
         * before the rest competes; `projectMaxTokens` caps how much of the pack
         * project records may take. The invariant `globalMinTokens +
         * projectMaxTokens <= budgetTokens` is enforced by clamping at resolve
         * time, so a bad pair can never overspend the pack.
         */
        quota: {
            globalMinTokens: number
            projectMaxTokens: number
        }
    }
    learn: {
        collectSignals: boolean
        autoDistill: boolean
        /**
         * Distillation route. Empty (the default) means "inherit the session's
         * own provider/model" — the plugin then follows whatever the user
         * already configured, with no separate LLM settings to keep in sync.
         */
        distillModel: { provider: string; model: string }
        maxDistillPerSession: number
        maxDistillTokensPerDay: number
        distillTimeoutMs: number
        /** Output budget for one distillation call (reasoning tokens count). */
        distillMaxTokens: number
        /** Adapter-owned reasoning effort id; empty = adapter default. */
        distillReasoningEffort: string
        minSignals: number
        /**
         * `inline` keeps distillation inside turn-stopping (bounded await);
         * `jobs` hands it to `ctx.jobs` so the turn closes immediately and the
         * work becomes observable/cancellable. Signals stay in L1 either way,
         * because neither runner survives process exit.
         */
        distillRunner: 'inline' | 'jobs'
        /**
         * Non-zero exits are *not* tool errors in this harness (only spawn
         * failures and aborts are), yet a failed command is the most common
         * real pain signal. `strong` reacts to exit >= 2 and to error markers
         * (`grep`-style exit 1 stays quiet), `all` reacts to any non-zero exit,
         * `off` ignores exit codes entirely.
         */
        exitCodeSignals: 'strong' | 'all' | 'off'
        /**
         * Undistilled signal groups picked up when a session starts. This is what
         * makes `distillRunner: 'jobs'` safe on one-shot surfaces (the job is
         * cancelled with its agent) and survives crashes mid-distillation.
         */
        maxRecoverPerSession: number
        /**
         * Recall count at which a `pending` record is promoted to `active`.
         *
         * Model-distilled candidates enter pending (DESIGN §7), but without a way
         * out the store drifts to mostly-pending: 55 of 94 records in the live
         * store. Promotion needs evidence of *use*, not just existence.
         */
        promoteAfterRecalls: number
        /** Net-positive recall record (successes > failures) required to promote. */
        promoteMinSuccessRatio: number
        /** Cap for one bulk-forget call. */
        bulkForgetLimit: number
        /** Wall-clock budget for one recovery pass (never stalls turn closure). */
        recoverBudgetMs: number
    }
    episodic: {
        enabled: boolean
        retentionDays: number
        captureUserText: 'redacted' | 'full' | 'none'
    }
    consolidate: {
        /** Days of recall bookkeeping kept (aggregates already live on records). */
        usageRetentionDays: number
        enabled: boolean
        everyNTasks: number
        everyDays: number
        archiveInsteadOfDelete: boolean
    }
    eval: {
        /** Trend/comparison window in days. */
        windowDays: number
        /**
         * Freeze a baseline automatically once a healthy window exists.
         *
         * Off by default: freezing is the human-reviewed gate-calibration step
         * (DESIGN §11). With no baseline the gate can only ever answer UNKNOWN —
         * which is exactly the state the live store was in.
         */
        autoFreezeBaseline: boolean
        /**
         * Quality floor for that automatic freeze: the window must reach this
         * success rate *and* stay under `autoFreezeMaxRework`.
         *
         * Without it the only condition was "enough metric rows", and a live
         * period with a 12% success rate and 6.1 rework rounds per task was
         * frozen as the reference the gate compares against — a rubber stamp.
         */
        autoFreezeMinSuccessRate: number
        /** Ceiling on the average rework rounds per task for an automatic freeze. */
        autoFreezeMaxRework: number
        /**
         * Replace an *already frozen* snapshot that fails that same quality gate,
         * once the current window passes it.
         *
         * Off by default: the snapshot is the reference a human calibrated
         * (DESIGN §11), so the plugin reports an unhealthy baseline and leaves the
         * replacement to `memory_stats({ setBaseline: true })` unless the user
         * asks for it. The knob exists because the opposite failure was real: a
         * `success_rate 0.122 / avg_rework 6.12` period had been frozen as the
         * reference, and no code path could undo it — every later period was
         * compared against it, so a genuine regression read as PASS.
         */
        autoRepairUnhealthyBaseline: boolean
        /** Tasks with metrics after which `memory_stats` proposes a human freeze. */
        proposeFreezeAfterTasks: number
    }
    git: {
        enabled: boolean
        autoCommit: 'off' | 'task-end' | 'immediate'
        checkpointMinutes: number
        /** Never automatic: pushing requires an explicit user instruction. */
        autoPush: false
        /** Milliseconds to wait for a cross-process export/commit lock. */
        lockTimeoutMs: number
    }
    sqlite: {
        journalMode: 'wal' | 'delete'
        busyTimeoutMs: number
        fallback: 'none' | 'json'
        /** Open memory roots kept alive; the least recently used are closed. */
        maxOpenRoots: number
    }
    /**
     * Optional semantic recall (DESIGN §14.3). Off by default: it is the only
     * feature that can spend money *outside* the bounded distillation path.
     */
    semantic: {
        enabled: boolean
        /** `remote` = OpenAI-compatible /embeddings endpoint. */
        provider: 'remote' | 'none'
        baseUrl: string
        /** Read the base URL from this env var instead of `baseUrl`. */
        baseUrlEnv: string
        model: string
        apiKeyEnv: string
        apiKey: string
        timeoutMs: number
        /** Wall-clock budget for one embedding run across all batches. */
        budgetMs: number
        /** Days a *previous* model's vectors are kept before being dropped. */
        foreignModelGraceDays: number
        /** Blend weight: 0 = lexical only, 1 = semantic only. */
        weight: number
        /** Only embed the query when lexical recall returned fewer hits than this. */
        minLexicalHits: number
        /** Records embedded per recall pass (backfill is incremental). */
        maxRecordsPerRun: number
        /** Minimum cosine similarity for a semantic-only hit to count. */
        minSimilarity: number
        /**
         * Cap on semantic-only candidates per query. Without it, semantically
         * "nearby" lessons pad every pack and the injected token count grows
         * ~2× for no accuracy gain (measured on the real corpus).
         */
        maxAdditions: number
        /**
         * Daily ceiling for embedding spend, in estimated tokens (UTC day, same
         * boundary as distillation). `0` disables the cap.
         *
         * Embeddings were the one paid path with no ceiling and no accounting;
         * once exhausted the recall pass degrades to lexical and says why.
         */
        maxTokensPerDay: number
    }
}

export const DEFAULT_CONFIG: MemoryConfig = {
    enabled: true,
    logFile: '~/.dsh/memory-plugin.log',
    routing: { defaultScope: 'project', subagentWrite: false },
    prompt: {
        protocol: { enabled: true, budgetTokens: 240, order: 60 },
        indexSummary: { enabled: true, budgetTokens: 150, maxTitles: 12, order: 61, profileBudgetTokens: 200 },
    },
    recall: {
        autoInject: true,
        budgetTokens: 600,
        maxItems: 5,
        minScore: 0.35,
        layers: ['project', 'global', 'profile'],
        sessionToolBudgetTokens: 20_000,
        maxBodyChars: 220,
        quota: { globalMinTokens: 0, projectMaxTokens: 0 },
    },
    learn: {
        collectSignals: true,
        autoDistill: true,
        distillModel: { provider: '', model: '' },
        maxDistillPerSession: 3,
        maxDistillTokensPerDay: 200_000,
        // Measured live: a flash-model JSON distillation turn takes >3s, so the
        // old 3s bound aborted every real call. The bound still exists — it just
        // reflects reality; `distillRunner: 'jobs'` is the escape hatch for
        // people who do not want the turn to wait at all.
        distillTimeoutMs: 15_000,
        distillMaxTokens: 2_000,
        distillReasoningEffort: '',
        minSignals: 1,
        distillRunner: 'inline',
        exitCodeSignals: 'strong',
        maxRecoverPerSession: 2,
        recoverBudgetMs: 20_000,
        promoteAfterRecalls: 3,
        promoteMinSuccessRatio: 0.5,
        bulkForgetLimit: 50,
    },
    episodic: { enabled: true, retentionDays: 90, captureUserText: 'redacted' },
    consolidate: { enabled: true, everyNTasks: 5, everyDays: 7, archiveInsteadOfDelete: true, usageRetentionDays: 180 },
    eval: {
        windowDays: 30,
        autoFreezeBaseline: false,
        autoFreezeMinSuccessRate: 0.5,
        autoFreezeMaxRework: 3,
        autoRepairUnhealthyBaseline: false,
        proposeFreezeAfterTasks: 5,
    },
    git: {
        /**
         * Deliberate opt-in: **off** by default.
         *
         * With `true` this plugin also `git init`s the memory root and commits
         * the text view automatically — a visible side effect on the user's
         * disk, so it has to be asked for (`git.enabled: true` in the profile
         * patch). `autoCommit` keeps its `task-end` default: it is a second
         * switch that only takes effect once `enabled` is true. Explicit paths
         * (`memory_sync`, `AutoCommitter.commitNow`) never consult `enabled`.
         */
        enabled: false,
        autoCommit: 'task-end',
        checkpointMinutes: 30,
        autoPush: false,
        /**
         * Milliseconds to wait for a cross-process export/commit lock.
         *
         * Two hosts (nvim-tui + web) can export and commit the same memory root;
         * SQLite serializes its own writes, but the text-view export and the git
         * commit had no cross-process coordination at all.
         */
        lockTimeoutMs: 10_000,
    },
    sqlite: { journalMode: 'wal', busyTimeoutMs: 5_000, fallback: 'none', maxOpenRoots: 4 },
    semantic: {
        enabled: false,
        provider: 'remote',
        baseUrl: '',
        baseUrlEnv: '',
        model: '',
        apiKeyEnv: '',
        apiKey: '',
        timeoutMs: 1_500,
        budgetMs: 8_000,
        foreignModelGraceDays: 30,
        weight: 0.5,
        minLexicalHits: 3,
        maxRecordsPerRun: 200,
        minSimilarity: 0.35,
        maxAdditions: 2,
        maxTokensPerDay: 200_000,
    },
}

type Dict = Record<string, unknown>

function obj(value: unknown): Dict {
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Dict) : {}
}

function bool(value: unknown, fallback: boolean): boolean {
    return typeof value === 'boolean' ? value : fallback
}

function num(value: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
    return Math.min(max, Math.max(min, value))
}

function str(value: unknown, fallback: string): string {
    return typeof value === 'string' && value !== '' ? value : fallback
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
    return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
}

const LAYERS: readonly Layer[] = ['project', 'global', 'profile', 'episodic']

function layers(value: unknown, fallback: Layer[]): Layer[] {
    if (!Array.isArray(value)) return fallback
    const picked = value.filter((v): v is Layer => typeof v === 'string' && (LAYERS as readonly string[]).includes(v))
    return picked.length > 0 ? picked : fallback
}

/**
 * Resolve the recall quota and enforce the pack invariant.
 *
 * `globalMinTokens + projectMaxTokens` may not exceed the recall budget: two
 * independent caps that together overflow would silently break the token budget
 * that everything else relies on. Clamping is deliberate (config resolution is
 * total and never throws) — the effective values are what the report shows.
 */
function quotaOf(value: unknown, fallback: { globalMinTokens: number; projectMaxTokens: number }, budgetTokens: number): { globalMinTokens: number; projectMaxTokens: number } {
    const raw = obj(value)
    const budget = Math.max(0, budgetTokens)
    const floor = num(raw['globalMinTokens'], fallback.globalMinTokens, 0, budget)
    const cap = num(raw['projectMaxTokens'], fallback.projectMaxTokens, 0, budget)
    const [globalMinTokens, projectMaxTokens] =
        floor + cap <= budget ? [floor, cap] : [Math.min(floor, budget), Math.max(0, budget - Math.min(floor, budget))]
    return { globalMinTokens, projectMaxTokens }
}

/** Resolve raw loader config into a total, validated configuration. */
export function resolveConfig(raw: unknown): MemoryConfig {
    const root = obj(raw)
    const routing = obj(root['routing'])
    const prompt = obj(root['prompt'])
    const protocol = obj(prompt['protocol'])
    const indexSummary = obj(prompt['indexSummary'])
    const recall = obj(root['recall'])
    const learn = obj(root['learn'])
    const distillModel = obj(learn['distillModel'])
    const episodic = obj(root['episodic'])
    const consolidate = obj(root['consolidate'])
    const rootEval = obj(root['eval'])
    const git = obj(root['git'])
    const sqlite = obj(root['sqlite'])
    const semantic = obj(root['semantic'])
    const d = DEFAULT_CONFIG

    const memoryHome = root['memoryHome']
    // The quota invariant is defined against the *resolved* budget, not the
    // default one: resolving 1200 with a default 600 silently clamped
    // `projectMaxTokens` to 300 and made a valid pair look invalid.
    const recallBudgetTokens = num(recall['budgetTokens'], d.recall.budgetTokens, 0, 20_000)
    return {
        enabled: bool(root['enabled'], d.enabled),
        logFile: str(root['logFile'], d.logFile),
        ...(typeof memoryHome === 'string' && memoryHome !== '' ? { memoryHome } : {}),
        routing: {
            defaultScope: oneOf(routing['defaultScope'], ['project', 'global'] as const, d.routing.defaultScope),
            subagentWrite: bool(routing['subagentWrite'], d.routing.subagentWrite),
        },
        prompt: {
            protocol: {
                enabled: bool(protocol['enabled'], d.prompt.protocol.enabled),
                budgetTokens: num(protocol['budgetTokens'], d.prompt.protocol.budgetTokens, 0, 4_000),
                order: num(protocol['order'], d.prompt.protocol.order, -10_000, 10_000),
            },
            indexSummary: {
                enabled: bool(indexSummary['enabled'], d.prompt.indexSummary.enabled),
                budgetTokens: num(indexSummary['budgetTokens'], d.prompt.indexSummary.budgetTokens, 0, 4_000),
                maxTitles: num(indexSummary['maxTitles'], d.prompt.indexSummary.maxTitles, 0, 200),
                order: num(indexSummary['order'], d.prompt.indexSummary.order, -10_000, 10_000),
                profileBudgetTokens: num(
                    indexSummary['profileBudgetTokens'],
                    d.prompt.indexSummary.profileBudgetTokens,
                    0,
                    600,
                ),
            },
        },
        recall: {
            autoInject: bool(recall['autoInject'], d.recall.autoInject),
            budgetTokens: recallBudgetTokens,
            maxItems: num(recall['maxItems'], d.recall.maxItems, 0, 100),
            minScore: num(recall['minScore'], d.recall.minScore, 0, 1),
            sessionToolBudgetTokens: num(recall['sessionToolBudgetTokens'], d.recall.sessionToolBudgetTokens, 0, 1_000_000),
            maxBodyChars: num(recall['maxBodyChars'], d.recall.maxBodyChars, 0, 4_000),
            quota: quotaOf(recall['quota'], d.recall.quota, recallBudgetTokens),
            layers: layers(recall['layers'], d.recall.layers),
        },
        learn: {
            collectSignals: bool(learn['collectSignals'], d.learn.collectSignals),
            autoDistill: bool(learn['autoDistill'], d.learn.autoDistill),
            distillModel: {
                provider: str(distillModel['provider'], d.learn.distillModel.provider),
                model: str(distillModel['model'], d.learn.distillModel.model),
            },
            maxDistillPerSession: num(learn['maxDistillPerSession'], d.learn.maxDistillPerSession, 0, 100),
            maxDistillTokensPerDay: num(learn['maxDistillTokensPerDay'], d.learn.maxDistillTokensPerDay, 0, 100_000_000),
            distillTimeoutMs: num(learn['distillTimeoutMs'], d.learn.distillTimeoutMs, 500, 60_000),
            distillMaxTokens: num(learn['distillMaxTokens'], d.learn.distillMaxTokens, 64, 32_000),
            distillReasoningEffort: str(learn['distillReasoningEffort'], d.learn.distillReasoningEffort),
            minSignals: num(learn['minSignals'], d.learn.minSignals, 0, 50),
            distillRunner: oneOf(learn['distillRunner'], ['inline', 'jobs'] as const, d.learn.distillRunner),
            exitCodeSignals: oneOf(
                learn['exitCodeSignals'],
                ['strong', 'all', 'off'] as const,
                d.learn.exitCodeSignals,
            ),
            maxRecoverPerSession: num(learn['maxRecoverPerSession'], d.learn.maxRecoverPerSession, 0, 20),
            recoverBudgetMs: num(learn['recoverBudgetMs'], d.learn.recoverBudgetMs, 1_000, 120_000),
            promoteAfterRecalls: num(learn['promoteAfterRecalls'], d.learn.promoteAfterRecalls, 1, 100),
            promoteMinSuccessRatio: num(learn['promoteMinSuccessRatio'], d.learn.promoteMinSuccessRatio, 0, 1),
            bulkForgetLimit: num(learn['bulkForgetLimit'], d.learn.bulkForgetLimit, 1, 1_000),
        },
        episodic: {
            enabled: bool(episodic['enabled'], d.episodic.enabled),
            retentionDays: num(episodic['retentionDays'], d.episodic.retentionDays, 1, 3_650),
            captureUserText: oneOf(
                episodic['captureUserText'],
                ['redacted', 'full', 'none'] as const,
                d.episodic.captureUserText,
            ),
        },
        consolidate: {
            enabled: bool(consolidate['enabled'], d.consolidate.enabled),
            everyNTasks: num(consolidate['everyNTasks'], d.consolidate.everyNTasks, 1, 1_000),
            everyDays: num(consolidate['everyDays'], d.consolidate.everyDays, 1, 365),
            archiveInsteadOfDelete: bool(consolidate['archiveInsteadOfDelete'], d.consolidate.archiveInsteadOfDelete),
            usageRetentionDays: num(consolidate['usageRetentionDays'], d.consolidate.usageRetentionDays, 7, 3_650),
        },
        eval: {
            windowDays: num(rootEval['windowDays'], d.eval.windowDays, 1, 365),
            autoFreezeBaseline: bool(rootEval['autoFreezeBaseline'], d.eval.autoFreezeBaseline),
            autoFreezeMinSuccessRate: num(
                rootEval['autoFreezeMinSuccessRate'],
                d.eval.autoFreezeMinSuccessRate,
                0,
                1,
            ),
            autoFreezeMaxRework: num(rootEval['autoFreezeMaxRework'], d.eval.autoFreezeMaxRework, 0, 100),
            autoRepairUnhealthyBaseline: bool(
                rootEval['autoRepairUnhealthyBaseline'],
                d.eval.autoRepairUnhealthyBaseline,
            ),
            proposeFreezeAfterTasks: num(
                rootEval['proposeFreezeAfterTasks'],
                d.eval.proposeFreezeAfterTasks,
                1,
                1_000,
            ),
        },
        git: {
            enabled: bool(git['enabled'], d.git.enabled),
            autoCommit: oneOf(git['autoCommit'], ['off', 'task-end', 'immediate'] as const, d.git.autoCommit),
            checkpointMinutes: num(git['checkpointMinutes'], d.git.checkpointMinutes, 1, 1_440),
            autoPush: false,
            lockTimeoutMs: num(git['lockTimeoutMs'], d.git.lockTimeoutMs, 0, 300_000),
        },
        sqlite: {
            journalMode: oneOf(sqlite['journalMode'], ['wal', 'delete'] as const, d.sqlite.journalMode),
            busyTimeoutMs: num(sqlite['busyTimeoutMs'], d.sqlite.busyTimeoutMs, 0, 60_000),
            fallback: oneOf(sqlite['fallback'], ['none', 'json'] as const, d.sqlite.fallback),
            maxOpenRoots: num(sqlite['maxOpenRoots'], d.sqlite.maxOpenRoots, 0, 64),
        },
        semantic: {
            enabled: bool(semantic['enabled'], d.semantic.enabled),
            provider: oneOf(semantic['provider'], ['remote', 'none'] as const, d.semantic.provider),
            baseUrl: str(semantic['baseUrl'], d.semantic.baseUrl),
            baseUrlEnv: str(semantic['baseUrlEnv'], d.semantic.baseUrlEnv),
            model: str(semantic['model'], d.semantic.model),
            apiKeyEnv: str(semantic['apiKeyEnv'], d.semantic.apiKeyEnv),
            apiKey: str(semantic['apiKey'], d.semantic.apiKey),
            timeoutMs: num(semantic['timeoutMs'], d.semantic.timeoutMs, 100, 30_000),
            weight: num(semantic['weight'], d.semantic.weight, 0, 1),
            minLexicalHits: num(semantic['minLexicalHits'], d.semantic.minLexicalHits, 0, 100),
            maxRecordsPerRun: num(semantic['maxRecordsPerRun'], d.semantic.maxRecordsPerRun, 0, 5_000),
            minSimilarity: num(semantic['minSimilarity'], d.semantic.minSimilarity, 0, 1),
            maxAdditions: num(semantic['maxAdditions'], d.semantic.maxAdditions, 0, 50),
            maxTokensPerDay: num(semantic['maxTokensPerDay'], d.semantic.maxTokensPerDay, 0, 100_000_000),
            budgetMs: num(semantic['budgetMs'], d.semantic.budgetMs, 200, 120_000),
            foreignModelGraceDays: num(semantic['foreignModelGraceDays'], d.semantic.foreignModelGraceDays, 1, 3_650),
        },
    }
}
