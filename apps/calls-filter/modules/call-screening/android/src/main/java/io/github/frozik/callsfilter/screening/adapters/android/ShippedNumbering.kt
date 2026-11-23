package io.github.frozik.callsfilter.screening.adapters.android

import java.time.Instant

private const val VERSION = "# version "
private const val SOURCE = "# source "
private const val FIELD = '\t'

/** A source the shipped table holds a download of: when it was made, and the codes it answers for. */
data class ShippedSource(val name: String, val atEpochMs: Long, val codes: List<String>)

/** The lines at the top of the shipped table: its version, and the sources in it. */
data class ShippedHeader(val version: String, val sources: List<ShippedSource>)

/** A row of the shipped table, its fields as text, empty for none. */
data class ShippedRow(val prefix: String, val source: String, val fields: List<String>)

fun shippedHeader(lines: List<String>): ShippedHeader {
  val comments = lines.takeWhile { it.startsWith("#") }
  val version = comments.firstOrNull { it.startsWith(VERSION) }?.removePrefix(VERSION) ?: error("the shipped table names its version")
  val sources =
    comments.filter { it.startsWith(SOURCE) }.map { line ->
      val (name, at, codes) = line.removePrefix(SOURCE).split(' ')
      ShippedSource(name, Instant.parse(at).toEpochMilli(), codes.split(','))
    }
  return ShippedHeader(version, sources)
}

fun shippedRow(line: String): ShippedRow {
  val fields = line.split(FIELD)
  return ShippedRow(fields[0], fields[1], fields.drop(2))
}

/**
 * What a newer shipped table may refill: everything but the part a source owns that the phone
 * downloaded after the table was made — that download is fresher than what ships.
 */
class SeedPlan(header: ShippedHeader, stored: List<ShippedSource>) {
  /** Sources the phone downloaded after the table was made, or that the table does not hold. */
  val kept: Set<String> =
    stored.filter { download ->
      val shipped = header.sources.find { it.name == download.name }
      shipped == null || download.atEpochMs > shipped.atEpochMs
    }.map { it.name }.toSet()

  private val owned = stored.filter { it.name in kept }.flatMap { it.codes }

  /** The shipped sources the catalogue takes, with their dates. */
  val recorded: List<ShippedSource> = header.sources.filter { it.name !in kept }

  fun takes(row: ShippedRow): Boolean = row.source !in kept && owned.none { row.prefix.startsWith(it) }
}
