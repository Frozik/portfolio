package io.github.frozik.callsfilter.screening.adapters.android

private val STATEMENT_END = Regex(";\\s*(?:\\n|$)")

/** The statements of a schema file one by one, as Android runs them: comment lines dropped. */
fun sqlStatements(script: String): List<String> = script
  .lineSequence()
  .filterNot { it.trimStart().startsWith("--") }
  .joinToString("\n")
  .split(STATEMENT_END)
  .map { it.trim() }
  .filter { it.isNotEmpty() }
