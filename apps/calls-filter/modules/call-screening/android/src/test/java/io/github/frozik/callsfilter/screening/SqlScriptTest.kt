package io.github.frozik.callsfilter.screening

import io.github.frozik.callsfilter.screening.adapters.android.sqlStatements
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class SqlScriptTest {
  @Test
  fun splitsAFileIntoItsStatementsWithoutTheComments() {
    val script =
      """
      -- the journal
      CREATE TABLE calls (
        id INTEGER PRIMARY KEY
      );

      CREATE INDEX calls_by_id ON calls (id);
      """.trimIndent()

    assertEquals(listOf("CREATE TABLE calls (\n  id INTEGER PRIMARY KEY\n)", "CREATE INDEX calls_by_id ON calls (id)"), sqlStatements(script))
  }

  @Test
  fun numbersTheSchemaFilesOneByOneFromTheFirst() {
    val files = File("src/main/assets/database").list().orEmpty().sorted()

    assertEquals(files.indices.map { "%03d".format(it + 1) }, files.map { it.take(3) })
    assertTrue(files.all { sqlStatements(File("src/main/assets/database/$it").readText()).isNotEmpty() })
  }
}
