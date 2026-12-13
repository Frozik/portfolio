package io.github.frozik.smartdialer.testline

import android.app.Activity
import android.os.Bundle

/** What a messenger's «Message» on a contact opens: here nothing but the proof it was opened. */
class TestlineMessageActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    title = "Testline message"
  }
}
