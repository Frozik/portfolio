# Call-filter core

The decision engine of the call filter, in pure Kotlin on the JVM: which group a caller falls
into, whether that group is in force at the moment of the call, and what it does with the call.
Two apps run it — [Calls Filter](../../apps/calls-filter/README.md) in its screening service and
[Smart Dialer](../../apps/smart-dialer/README.md) — so the answer is written once.

- `domain/` — the ruleset as data (`Ruleset`, groups, members, conditions), `decide`, the
  membership of a caller, the policy clock, the name normalization and the redaction of numbers
  for diagnostics. No Android, no wire format.
- `infrastructure/RulesetDecoder` — the ruleset's wire format (`libs/proto`,
  `frozik.callsfilter.v1`) to the domain; the Java-lite classes are generated here at build time,
  and nothing else sees them (Konsist).
- `fixtures/screening.json` — scenarios with the answers Calls Filter's TypeScript gave; the core's
  `SharedFixturesTest` must give the same.

Both apps include this build (`includeBuild`) and depend on
`io.github.frozik.callfilter:call-filter-core`. Calls Filter compiles with the Kotlin of its Expo
toolchain (2.1), so the core is compiled as Kotlin 2.2 and hands on `kotlin-stdlib` 2.2
(see `.claude/rules/known-debt.md`).

```sh
apps/smart-dialer/gradlew -p libs/call-filter-core --max-workers=2 test
```
