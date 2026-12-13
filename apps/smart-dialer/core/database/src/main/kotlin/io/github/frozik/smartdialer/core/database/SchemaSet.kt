package io.github.frozik.smartdialer.core.database

import app.cash.sqldelight.db.QueryResult
import app.cash.sqldelight.db.SqlSchema

/** One module's tables in the shared database: their owner's name and the schema SQLDelight generated for them. */
class SchemaSet(val owner: String, val schema: SqlSchema<QueryResult.Value<Unit>>)
