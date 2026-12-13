package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.content.Context
import android.os.UserManager
import io.github.frozik.smartdialer.feature.screening.application.UnlockState

class AndroidUnlockState(context: Context) : UnlockState {
  private val users = context.getSystemService(UserManager::class.java)

  override fun unlocked() = users.isUserUnlocked
}
