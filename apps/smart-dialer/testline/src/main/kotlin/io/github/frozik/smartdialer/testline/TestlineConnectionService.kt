package io.github.frozik.smartdialer.testline

import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.telecom.Conference
import android.telecom.Connection
import android.telecom.ConnectionRequest
import android.telecom.ConnectionService
import android.telecom.DisconnectCause
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager

/** `Connection.PROPERTY_EMERGENCY_CALLBACK_MODE`, hidden from apps; Telecom hands it on as the public `Call.Details` one. */
private const val EMERGENCY_CALLBACK_MODE = 1

/** Rings a call as the scenario in its extras says: the name on time or late; answered, held or hung up as Telecom asks. */
class TestlineConnectionService : ConnectionService() {
  private val main = Handler(Looper.getMainLooper())

  /** The line's account, as Telecom names it when the first call comes. */
  private var account: PhoneAccountHandle? = null

  override fun onCreateIncomingConnection(account: PhoneAccountHandle?, request: ConnectionRequest): Connection {
    this.account = account ?: request.accountHandle
    val scenario = RingScenario.of(request.extras.getBundle(TelecomManager.EXTRA_INCOMING_CALL_EXTRAS) ?: request.extras)
    val connection = TestlineConnection()
    connection.setAddress(Uri.fromParts("tel", scenario.number, null), scenario.numberPresentation)
    connection.connectionCapabilities = Connection.CAPABILITY_HOLD or Connection.CAPABILITY_SUPPORT_HOLD or Connection.CAPABILITY_MUTE
    if (scenario.emergencyCallback) connection.connectionProperties = EMERGENCY_CALLBACK_MODE
    if (scenario.nameAfterMs == 0L) {
      connection.setCallerDisplayName(scenario.name, scenario.namePresentation)
    } else {
      main.postDelayed({ connection.setCallerDisplayName(scenario.name, scenario.namePresentation) }, scenario.nameAfterMs)
    }
    connection.setRinging()
    TestlineConnection.open += connection
    TestlineConnection.open.forEach { it.setConferenceableConnections(TestlineConnection.open - it) }
    return connection
  }

  /** Two calls merged, as a network's conference bridge would: one call with both on it. */
  override fun onConference(first: Connection, second: Connection) {
    val conference = TestlineConference(account ?: return)
    conference.addConnection(first)
    conference.addConnection(second)
    conference.setActive()
    TestlineConference.open += conference
    addConference(conference)
  }
}

internal class TestlineConference(account: PhoneAccountHandle) : Conference(account) {
  init {
    connectionCapabilities = Connection.CAPABILITY_HOLD or Connection.CAPABILITY_SUPPORT_HOLD or Connection.CAPABILITY_MUTE
  }

  override fun onDisconnect() = end(DisconnectCause.LOCAL)

  /** The bridge goes down with everyone on it. */
  fun end(cause: Int) {
    connections.toList().forEach { (it as? TestlineConnection)?.end(cause) }
    setDisconnected(DisconnectCause(cause))
    open -= this
    destroy()
  }

  companion object {
    /** The conferences the line has up, for the commands that end them. */
    val open = mutableListOf<TestlineConference>()
  }

  override fun onHold() = setOnHold()

  override fun onUnhold() = setActive()
}

internal class TestlineConnection : Connection() {

  override fun onAnswer() = setActive()

  override fun onReject() = end(DisconnectCause.REJECTED)

  /** A rejection with a reason — a filter turning a caller away — ends the call like a plain one. */
  override fun onReject(rejectReason: Int) = end(DisconnectCause.REJECTED)

  override fun onDisconnect() = end(DisconnectCause.LOCAL)

  override fun onHold() = setOnHold()

  override fun onUnhold() = setActive()

  fun end(cause: Int) {
    setDisconnected(DisconnectCause(cause))
    open -= this
    destroy()
  }

  companion object {
    /** The calls the line has up, for the commands that end them. */
    val open = mutableListOf<TestlineConnection>()
  }
}
