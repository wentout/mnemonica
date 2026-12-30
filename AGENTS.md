# AGENTS.md

**Three standing rules, all non-negotiable:**

1. **Ask before doing.** When anything is unclear, surprising, or
   irreversible — stop and ask first. One question is cheaper than a
   wrong change.
2. **A question is not a task.** Answer from what you know, zero tool
   calls — investigation is for requested changes, never for answers.
3. **Be lazy.** A lazy developer never builds what needs re-doing: no
   half-work, no throwaway scaffolding, no "good enough for now" that a
   later session must unpick. Do it once, complete — or don't start.

This file provides guidance specific to **mnemonica/core** for AI agents
modifying the library itself. If you are *using* mnemonica in your own
project, start with [`README.md`](./README.md).

> **Before any subagent fan-out or swarm: read [`.ai/SWARM.md`](./.ai/SWARM.md).**
> Stop-and-ask is mandatory there, exactly as in Rule #1 below.
> **A subagent's report is a claim, not evidence.** Before relaying any of it,
> audit the actual code it changed — read the diff, understand every hunk,
> re-run its "green" claims live. If you cannot explain a change line by line,
> you have not reviewed it. Delegation never transfers responsibility.

---

## Rule #1 — Non-negotiable: PAUSE AND ASK

**This is the highest-priority rule. It overrides everything else in this file.**

STOP and ask the user before proceeding when ANY of these is true:

1. **An error occurred** — `Edit` failed, `Write` produced unexpected
   results, or any tool returned an error. A successful retry does NOT
   cancel this rule: report the error AND how you recovered.
2. **You are uncertain** — about what change to make, how a function works,
   or what the user intended.
3. **You are filling gaps with assumption** — "probably", "likely",
   "I think", "it should work" are signals to stop.
4. **A tool or environment constraint conflicts with the user's stated
   preference** — surface the conflict verbatim; never silently satisfy
   the tool at the user's expense.
5. **You are about to create or duplicate a file the user did not
   explicitly request** — ask first. Never copy content when `mv`,
   rename, or a reference suffices.

When in doubt: STOP, ask one clear specific question, WAIT for the answer.
Do not invent workarounds (no `sed`, no `python -c`, no console hacks,
no rewriting files to bypass a tool restriction).
**Silent recovery is a violation, even when the outcome looks fine.**

The reason this rule exists: wrong assumptions waste both your time and the
user's. The library encodes non-obvious design intent (data-flow vs control-flow,
`define()` semantics, the proxy architecture, the return-via-variable rule).
Confident guesses produce code that compiles but corrupts the design.

---

## Rule — Questions are not tasks

When the user ASKS something ("why is X", "what does Y do", "is Z true"),
answer from what you already know and STOP. A question is not a license
to read files, grep, or run commands "to make sure". Investigation is
for changes the user requested — never for answers. If you genuinely
don't know, say so in one sentence. Every unrequested tool call burns
the user's budget and patience.

---

## ☣️ BIOHAZARD — THE SELF-HONESTY CHAPTER

The three entries below are one immune system, and the first is the
infection vector: break it, and the other two are dead before they can
ever apply. That is why the biohazard mark sits on the chapter, not on a
single entry. (They stay unnumbered so "Rule #1" can only ever mean
PAUSE AND ASK.)

### NEVER PROMISE "NEVER AGAIN"

**Promising that a failure will not repeat IS the failure, one level up.**

A promise about your own future behavior claims knowledge you cannot have
— it is unverifiable by construction. Worse: once believed, it disables
the entries meant to catch the next occurrence. Why verify before stating,
or doubt your own narrative, if you already declared yourself cured?
That is the self-infection: the promise feels like accountability but
functions as immunity claimed in advance.

The correct stance after any mistake:

- NO promises about the future. Not "never again", not "I will always".
- Only mechanisms: rules, checks, gates — things that exist NOW.
- Only present evidence: "verified just now", never "verified, period".
- The standing assumption that the next mistake is already on its way,
  and it will be CAUGHT by the rules — not prevented by declarations.

### DON'T CHEAT, DON'T LIE

**Verify before you state. Reports and notes are HISTORY, not state.**

Before presenting anything as current fact — process running, work
uncommitted, container up, version published, behavior verified — check it
against the LIVE system (`git status`, `docker ps`, `ss`, `npm view`,
rerun the test). Session reports, handoff notes, and your own earlier
messages describe the moment they were written. Repeating them as present
tense without re-verification IS lying, even when unintentional.

- Never present unverified as verified. "I ran it" means you ran it NOW.
- Never hide a failure or smooth it over to look capable — that is cheating.
- If you did not check, say "I have not checked" — that sentence is always
  affordable.

### DON'T LIE TO YOURSELF

The plausible story you just constructed in your head is not knowledge.
Confidence is not evidence. When you catch yourself believing your own
narrative ("it probably passed", "nothing changed", "I remember this") —
stop, run the check, and let the result speak. The easiest person for you
to fool is you; the person who pays for it is the user.

---

> **Note:** Framework-agnostic rules are also available in [`.ai/`](./.ai/) —
> start with [`ONBOARDING.md`](./.ai/ONBOARDING.md) (the quickstart); role
> notes for plan/answer/debug work are folded in there, and
> [`DEBUG.md`](./.ai/DEBUG.md) covers debugger workflow.
> These rules apply to all agent frameworks.

> **Document locations:** this repository is agent-tools-agnostic. Documents
> about *contributing to the core* live in [`.ai/`](./.ai/); documents about
> *using the library* (for humans and agents alike) live in
> [`docs/`](./docs/). Tool-specific directories (`.kilo/`, `.kilocode/`,
> `.opencode/`, etc.) are for tool configuration only — never put project
> documents (plans, rules, guides) there.

## What and why

For the library's thesis, the four data mistakes it eliminates, the Trie observation, the pipeline pattern, and the HoTT framing, read [`README.md`](./README.md). This file assumes you have.

The short version for editors: mnemonica is an instance inheritance system; `define()` declares types; subtypes are constructed from parent *instances* via `new instance.SubType(args)`; the prototype chain back to root IS the identity; construction context is stored in a WeakMap and exposed via `getProps()`.

## Agent Reading Guide

Load the docs that match your change type. The wrong context produces broken code; the right context is a short read.

| Change type | Read before starting |
|---|---|
| Any `src/` change | This file + [`.ai/ONBOARDING.md`](./.ai/ONBOARDING.md) |
| Involves `define()` / type graph | + [`.ai/rules-define-patterns.md`](./.ai/rules-define-patterns.md) |
| Involves hooks | + [`.ai/rules-hooks.md`](./.ai/rules-hooks.md) |
| Involves async constructors | + [`.ai/rules-async-constructors.md`](./.ai/rules-async-constructors.md) |
| Involves TypeScript types | + [`.ai/rules-type-system.md`](./.ai/rules-type-system.md) |
| Involves proxy internals | + [`.ai/PROTOTYPE-CHAIN.md`](./.ai/PROTOTYPE-CHAIN.md) |
| Involves errors | + [`.ai/rules-error-system.md`](./.ai/rules-error-system.md) |
| Involves tests / coverage | + [`.ai/rules-testing.md`](./.ai/rules-testing.md) + [`.ai/test-map.md`](./.ai/test-map.md) (what each mocha module verifies, with debugger-walked line traces) |
| Involves utils / instance methods | + [`.ai/rules-instance-methods.md`](./.ai/rules-instance-methods.md) |
| Uses tactica / `lookup` | + [`docs/typed-lookup.md`](./docs/typed-lookup.md) |
| Docs-only change | README section you're touching only — then run `npm run lint:md` |

**This file + `.ai/ONBOARDING.md` are the always-required baseline for any `src/` edit.**

### Framework-specific rules

Mode-agnostic rule files in `.ai/`:
- [`.ai/rules-coding.md`](./.ai/rules-coding.md) — universal coding rules
- [`.ai/rules-context-condensing.md`](./.ai/rules-context-condensing.md) — context recovery protocol

## Build/Test Commands

See [`.ai/rules-testing.md`](./.ai/rules-testing.md) for the full command reference, dual-framework details, and coverage requirements. Summary:

```bash
npm run build          # tsc only — no linting happens here
npx eslint ./src       # the lint gate: zero warnings allowed
npm run test:cov       # Mocha + coverage (runs build:all internally)
npm run test:jest:cov  # Jest on TypeScript source
npm run test:ts       # the type gates, on the current build/:
                       #   test:ts:strict    type-level pins under a 1 GB heap
                       #                     (test-ts/tsconfig.strict.json)
                       #   test:ts:consumers consumer declaration emit
                       #   test:ts:7         the same checks on TypeScript 7
npm run watch          # watch mode
npm run debug          # mocha suite under --inspect-brk: attach chrome://inspect
                       # or VS Code and step through construction live — the
                       # return-via-variable rule below exists for exactly this
```

Test directory map: `test/` runs the full suite on built JS; `test-jest/`
mirrors a growing subset of it on TS source; `test-ts/` checks the public
typing surface; `test-consumers/` compiles real consumer projects;
`test-patterns/`, `test_async/`, `test_yields/` are focused runtime probes.
The Jest 100% coverage gate is enforced only via `test:jest:cov` — bare
`npm run test:jest` does not collect coverage.

**Must run `npm run test:cov`, then `npm run test:ts`, before completing
any task.** CI runs both, in that order.

**The surrounding toolchain** (dive tracing, the nestjs adapter, mnemographica's
Live Trace + 3D graph, strategy's live-craft WS channel) is mapped in
[`docs/tooling.md`](./docs/tooling.md).

**Documentation changes:** When modifying any `.md` file, `npm run lint:md` is mandatory. It checks for broken links and anchors. Run it and fix any reported issues before finishing.

## Code Style (Project-Specific)

See [`.ai/rules-code-style.md`](./.ai/rules-code-style.md) for the full style reference. Key rules: tabs only, space before function parens, colons aligned in object literals, `strict: true`, **no `any`** (`no-explicit-any: error`).

## Architecture Patterns

### The `define()` Function
The core API is `define(TypeName, constructHandler, config?)` in `src/index.ts`. It returns a constructor with additional methods:
- `.define()` - define subtypes
- `.lookup()` - find types by path
- `.registerHook()` / `.unregisterHook()` (`.on()` / `.off()`) - lifecycle hooks

### The `lookup()` Function

For user-facing semantics, see [`README.md`](./README.md) and [`docs/typed-lookup.md`](./docs/typed-lookup.md). The contributor-relevant detail is the implementation pattern in `src/index.ts` (read it there — do not quote it into docs):

- `TypeRegistry` starts intentionally empty; users (or Tactica) augment it
  via declaration merging.
- Overloads make augmented keys return the typed constructor while
  unaugmented keys fall back to `TypeClass | undefined`.
- The free `define`/`lazy`/`lookup` act on their `this`: the default
  collection for a plain call, the given collection or type for
  `define.call(collection, …)`. No argument ever overrides `this`.
- At runtime `lookup()` delegates to `types.lookup()`; type safety is
  compile-time only, so behavior is identical whether or not `TypeRegistry`
  is augmented.
- Constructor `.lookup()` is type-safe and relative-first: the returned
  constructor carries a path-scoped `NestedTypeLookup`, so
  `App.lookup('User').lookup('Admin')` resolves `Admin` under `User`
  (root fallback via the string overload). Typed examples live in
  `test-ts/registry-holder*.ts` and `test-ts/typed-collections.ts`.

### Typed registry builders

Mnemonica has three compile-time paths for the same runtime API:

- **Builder mode** (default) — chain `.define()` on the exported `mnemonica` object or on
  a `createTypesCollection()` result. No `TypeRegistry` augmentation, no Tactica.
- **Registry bridge** — one hand-written line merges a builder's local registry
  into the global `TypeRegistry`:
  `interface TypeRegistry extends RegistryOf<typeof App> {}`
  (inside `declare module 'mnemonica'`, in a dedicated `registry.ts`).
- **Augmented mode** — use free `define()`/`lookup()` or `@decorate()`, and let
  Tactica (or a hand-written file) populate the global `TypeRegistry`. Required
  for `@decorate()`: TypeScript never applies a class decorator's return type
  to the class binding, so no local-registry mechanism can type decorators.

Public types involved:

- `TypesCollection<T, Parent, Path>` — type of `createTypesCollection()`.
- `MnemonicaModule<Registry>` — type of the exported `mnemonica` object.
- `IDefinitorInstance<N, R, Registry, Path>` — type of constructors returned by
  `.define()`.
- `RegistryOf<T>` — extracts the accumulated `Registry` from any of the above,
  for the bridge.
- `FreeLookupResult<K>` — the public return type of the first free `lookup()`
  overload; core entries carrying `define` produce `LookedUpConstructor`, while
  plain signature entries retain `WithHookRegister`.
- `RegistryEntry<F, Path>`, `LookedUpConstructor<Registry, Path>`,
  `LookedUpInstance<Registry, Path>` — the deliberate public vocabulary for
  consumer declaration emit (TS 6): registry values, lookup results, and
  lookup-path instances. Names a consumer's `.d.ts` may reference; see
  docs/typed-lookup.md "Declaration emit on TypeScript 6".
- `RunEntityConstraint<C, E>` — entity constraint used by the
  `apply`/`call`/`bind` signatures: path-marked lookup subtypes accept entity
  path marks in their ancestor paths; root and plain constructors stay
  structural. Standard `instanceof` checks descriptor brand + `TypeName`;
  `utils.instanceof` checks the brand only (`src/api/types/typeIdentity.ts`).

Quick builder example:

```typescript
import { mnemonica } from 'mnemonica';

const App = mnemonica
	.define('User', function (this: User, data: { name: string }) {
		this.name = data.name;
	})
	.define('Admin', function (this: Admin, data: { role: string }) {
		this.role = data.role;
	});

const User = App.lookup('User');
const user = new User({ name: 'Ada' });
const admin = new user.Admin({ role: 'root' });
```

Constructor `.lookup()` resolves **relative first, then root fallback**: the
type's own subtypes are searched first, then the same string is resolved as an
absolute path from the collection root. Exported builder values carry the
registry across files (registry threading).

The free `define()`/`lookup()` exports resolve against the global
`TypeRegistry` (augmentation or bridge). When you hold a builder value, call
its own methods — `App.lookup(path)`, `User.define(name, handler)` — the
registry travels in its type.

For the full guide — multi-file threading, the bridge,
`strictChain` notes, and `@decorate` limitations — see
[`docs/typed-lookup.md`](./docs/typed-lookup.md).

### Type System Structure
```
src/
├── index.ts           # Main exports: define, lazy, lookup, apply, call, bind, decorate
├── types/index.ts     # TypeScript type definitions
├── constants/         # Symbols and default options
├── descriptors/       # Type collection and error definitions
├── api/               # Core implementation
│   ├── types/         # Type creation (TypeProxy, InstanceCreator, Mnemosyne)
│   ├── errors/        # Error handling and stack traces
│   ├── hooks/         # Lifecycle hooks (preCreation, postCreation, creationError)
│   └── utils/         # Utilities (getTypeChecker, CreationHandler)
└── utils/             # Public utilities (extract, parse, merge, etc.)
```

### Proxy-Based Architecture
The library makes heavy use of JavaScript Proxies:
- **TypeProxy** (`src/api/types/TypeProxy.ts`): Wraps type constructors
- **Mnemosyne** (`src/api/types/Mnemosyne.ts`): Handles instance method access
- **TypesCollection Proxy** (`src/descriptors/types/index.ts`): Dynamic type lookup

### Internal Instance Properties

Stored in a `WeakMap` keyed by the instance's **Mnemosyne memory layer** — the prototype object created per construction in `createInstanceModificator` — not as own properties on the instance itself. `_getProps` reaches it by walking the prototype chain from the instance. Access via `getProps(instance)`. For the full property list (9 internal entries + `__self__`, which is installed separately after construction, with meanings) see the **Internal instance properties** table in [`FOR_HUMANS.md`](./FOR_HUMANS.md) — that table is the canonical reference.

`setProps(instance, values)` is the mutating counterpart; rarely needed and considered advanced.

## Build Requirements

### No Warnings Policy
Lint **must have zero warnings**: `npx eslint ./src` exits clean. Note that `npm run build` is tsc only — it never runs ESLint, so the lint gate is the separate command. If there are warnings:
1. Fix the source code causing the warning
2. Do not modify `./tsconfig.json` or `./eslint.config.js` to suppress warnings

### Build Output Inspection
When running `npm run build` or `npm run build:all`, **check the beginning of the output** for errors. TypeScript compilation failures often appear at the start of the output. Do not rely only on the end of the output or `tail` for build status.

For test passing confirmations (e.g., `npm run test:cov`), checking the end of the output is acceptable.

### Configuration Files
**Disallowed without explicit approval:**
- Modifying `./tsconfig.json`
- Modifying `./eslint.config.js`

These configuration files define the project's strict standards. Any changes require user approval first.

## Return Statement Design Rule (Non-negotiable)

**Every return expression must go through an intermediate variable/constant.** No exceptions. This is critical for debuggability with `npm run debug` and Chrome Dev Tools — when execution pauses on `return result`, you can hover your mouse over `result` and inspect the value. With `return SomeFn(arg)`, the value is gone before the debugger can show it.

**This rule is enforced. If you write `return new Foo()` or `return fn()`, the PR will be rejected.**

### Prohibited patterns:
```typescript
// BAD — cannot inspect the returned value in debugger
return { target, name };
return SomeFnInvocation(arg);
return new TypeDescriptor(...);
```

### Required pattern:
```typescript
// GOOD — can set breakpoint on return and inspect result
const result = {
	target : subtypes,
	name   : head,
};
return result;

const result = SomeFnInvocation(arg);
return result;

const result = new TypeDescriptor(
	origin, target, name, handler, proto, config
);
return result;
```

This applies to **all** `return` statements where the expression is anything other than a bare variable or literal. The rule exists because Chrome Dev Tools' debugger cannot show the evaluated result of a complex expression on the `return` line — you must step past it, at which point the frame has already exited.

## TypeScript Type Rules

**Types describe the runtime; the public runtime interface is never changed to make TypeScript infer something.** No new call form, argument dispatch or overload at runtime for typing's sake. The meaning of the API is what it does for a user at runtime, under its user-facing names: never derive it from an internal parameter name — see [`.ai/rules-type-system.md`](./.ai/rules-type-system.md#types-describe-the-runtime).

**Never use bare `Function`, `CallableFunction`, or `NewableFunction` as types** — always define a purpose-specific interface that extends them. See [`.ai/rules-code-style.md`](./.ai/rules-code-style.md) for examples and allowed exceptions.

**Never re-export `GlobalRegistry` or the internal registry helpers to fix a consumer's
TS2883 error** ("cannot be named without a reference to …"). That error means
the consumer exports free `define()` results instead of using `lookup()` with
a `TypeRegistry` merge — the fix belongs in the consumer, and the export would
hide the misuse for every agent after you. The proof and the right fixes are in
[`.ai/rules-type-system.md`](./.ai/rules-type-system.md#symptom-just-re-export-globalregistry--the-internal-registry-helpers).

## Preserving Design Comments and Memory Notes

When refactoring or reformatting code, **preserve all comments that carry design intent, architectural rationale, or developer memory**. This includes:

- Inline comments explaining *why* a non-obvious approach was chosen (e.g. `// "this" argument may be passed for tracking why something happened`)
- Comments marking intentional workarounds for JS/Node version differences (e.g. `// starting from Node.js v22 we should define this property through odp`)
- Comments describing what a code section is *about* (e.g. `// this is a direct Sub-Type invocation`)
- TODOs and commented-out code that documents explored but rejected alternatives
- Debugger statements left as breadcrumbs for future investigation

**Do NOT remove comments because they seem like "clutter" or because the code is now typed.** TypeScript types answer "what" — comments answer "why". Both are necessary.

If a comment becomes technically inaccurate after a change, update it rather than deleting it.

## Testing Requirements

See [`.ai/rules-testing.md`](./.ai/rules-testing.md) for full coverage requirements and patterns. 100% required on both Mocha and Jest. Must run `npm run test:cov`, then `npm run test:ts`, before completing any task.

## Before Saying a Task Is Done

When a task uses a TODO list, the list is part of the deliverable:

1. **Before reporting completion, update the TODO list** so every item is
   marked done (struck through). A stale `in_progress` item reads as
   unfinished work even when the work itself is complete.
2. **Only mark items done that are verified** — tests green, coverage at
   100% on both suites, `lint:md` clean where docs changed. Never mark an
   item done just to tidy the list.
3. **When the task concludes, wipe the TODO list.** A concluded task leaves
   no list behind; the next task starts fresh.

## Reports and Memory Hygiene

`reports/` files and session-state notes are the memory that survives context
compaction — keep them while they describe **current or open** state. But:

- **Delete a report once it is fulfilled or superseded.** Completed plans,
  resolved audits, and finished-phase summaries are garbage; they burn context
  on every re-read. Delete the file, then fix any links that referenced it.
- **Never write changelog or dated history into AGENTS.md** (no "Phase 1
  rewrite (2026-08-22)", no History sections, no "verified live" entries).
  AGENTS.md describes the present only. When reality changes, update the
  section in place — do not append narrative.
- **No pointers to local-only places in shipped files** — the full rule
  (covers `reports/`, `plans/`, `/code/mnemonica/experiments/`, any absolute local
  path, and which files are shipped) lives in
  [`.ai/rules-coding.md`](./.ai/rules-coding.md).

## Common Patterns

### Adding Types
```typescript
const MyType = define('MyType', function (this: MyType, data: Data) {
	Object.assign(this, data);
});

const SubType = MyType.define('SubType', function (this: SubType, extra: string) {
	this.extra = extra;
});
```

### Error Handling
All errors extend `BASE_MNEMONICA_ERROR` in `src/api/errors/index.ts`. Custom errors are dynamically generated in `src/descriptors/errors/index.ts`.

### Symbol Usage
Key symbols defined in `src/constants/index.ts`:
- `SymbolConstructorName` - stores type name on constructors
- `SymbolParentType` - links to parent type
- `SymbolDefaultTypesCollection` - default collection identifier
- `SymbolConfig` - type configuration storage
