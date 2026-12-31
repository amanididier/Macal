package expo.modules.macalnative

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Telephony
import android.telephony.SubscriptionManager
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MacalNativeModule : Module() {
  private var smsReceiver: BroadcastReceiver? = null
  private var smsReceiverContext: Context? = null

  override fun definition() = ModuleDefinition {
    Name("MacalNative")
    Events("onSmsReceived")

    Function("getDeviceProfile") {
      val context = requireContext()
      mapOf(
        "manufacturer" to Build.MANUFACTURER,
        "model" to Build.MODEL,
        "androidVersion" to Build.VERSION.RELEASE,
        "apiLevel" to Build.VERSION.SDK_INT,
        "hasTelephony" to context.packageManager.hasSystemFeature(PackageManager.FEATURE_TELEPHONY)
      )
    }

    Function("getSimSubscriptions") {
      val context = requireContext()
      val permissionGranted =
        context.checkSelfPermission(Manifest.permission.READ_PHONE_STATE) ==
          PackageManager.PERMISSION_GRANTED

      if (!permissionGranted) {
        return@Function mapOf(
          "permissionGranted" to false,
          "subscriptions" to emptyList<Map<String, Any>>()
        )
      }

      val subscriptionManager =
        context.getSystemService(SubscriptionManager::class.java)

      val subscriptions = subscriptionManager?.activeSubscriptionInfoList
        ?.map { info ->
          mapOf(
            "carrierName" to (info.carrierName?.toString() ?: "Unknown network"),
            "displayName" to (info.displayName?.toString() ?: "SIM"),
            "simSlotIndex" to info.simSlotIndex,
            "countryIso" to (info.countryIso ?: ""),
            "subscriptionId" to info.subscriptionId
          )
        } ?: emptyList()

      mapOf(
        "permissionGranted" to true,
        "subscriptions" to subscriptions
      )
    }

    AsyncFunction("getInboxMessagesAsync") { requestedLimit: Int ->
      val context = requireContext()
      if (context.checkSelfPermission(Manifest.permission.READ_SMS) != PackageManager.PERMISSION_GRANTED) {
        throw SecurityException("SMS read permission was not granted")
      }

      val safeLimit = requestedLimit.coerceIn(1, 500)
      val projection = arrayOf(
        Telephony.Sms._ID,
        Telephony.Sms.ADDRESS,
        Telephony.Sms.BODY,
        Telephony.Sms.DATE,
        Telephony.Sms.DATE_SENT,
        Telephony.Sms.READ,
        Telephony.Sms.THREAD_ID,
        Telephony.Sms.TYPE
      )
      val messages = mutableListOf<Map<String, Any>>()

      context.contentResolver.query(
        Telephony.Sms.Inbox.CONTENT_URI,
        projection,
        null,
        null,
        "${Telephony.Sms.DATE} DESC"
      )?.use { cursor ->
        val idIndex = cursor.getColumnIndexOrThrow(Telephony.Sms._ID)
        val addressIndex = cursor.getColumnIndexOrThrow(Telephony.Sms.ADDRESS)
        val bodyIndex = cursor.getColumnIndexOrThrow(Telephony.Sms.BODY)
        val dateIndex = cursor.getColumnIndexOrThrow(Telephony.Sms.DATE)
        val dateSentIndex = cursor.getColumnIndexOrThrow(Telephony.Sms.DATE_SENT)
        val readIndex = cursor.getColumnIndexOrThrow(Telephony.Sms.READ)
        val threadIdIndex = cursor.getColumnIndexOrThrow(Telephony.Sms.THREAD_ID)
        val typeIndex = cursor.getColumnIndexOrThrow(Telephony.Sms.TYPE)

        while (cursor.moveToNext() && messages.size < safeLimit) {
          messages.add(
            mapOf(
              "id" to cursor.getLong(idIndex),
              "address" to (cursor.getString(addressIndex) ?: ""),
              "body" to (cursor.getString(bodyIndex) ?: ""),
              "date" to cursor.getLong(dateIndex),
              "dateSent" to cursor.getLong(dateSentIndex),
              "read" to (cursor.getInt(readIndex) != 0),
              "threadId" to cursor.getLong(threadIdIndex),
              "type" to cursor.getInt(typeIndex)
            )
          )
        }
      }

      mapOf("count" to messages.size, "messages" to messages)
    }

    Function("startSmsReceiver") {
      val context = requireContext().applicationContext
      if (context.checkSelfPermission(Manifest.permission.RECEIVE_SMS) != PackageManager.PERMISSION_GRANTED) {
        throw SecurityException("SMS receive permission was not granted")
      }
      if (smsReceiver != null) {
        return@Function mapOf("started" to true, "alreadyRunning" to true)
      }

      val receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
          if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
          val parts = Telephony.Sms.Intents.getMessagesFromIntent(intent) ?: return
          if (parts.isEmpty()) return

          val first = parts.first()
          val body = parts.joinToString(separator = "") { it.messageBody ?: "" }
          sendEvent(
            "onSmsReceived",
            mapOf(
              "id" to -1L,
              "address" to (first.originatingAddress ?: ""),
              "body" to body,
              "date" to first.timestampMillis,
              "dateSent" to first.timestampMillis,
              "read" to false,
              "threadId" to -1L,
              "type" to Telephony.Sms.MESSAGE_TYPE_INBOX
            )
          )
        }
      }

      val filter = IntentFilter(Telephony.Sms.Intents.SMS_RECEIVED_ACTION)
      ContextCompat.registerReceiver(
        context,
        receiver,
        filter,
        ContextCompat.RECEIVER_EXPORTED
      )
      smsReceiver = receiver
      smsReceiverContext = context
      mapOf("started" to true, "alreadyRunning" to false)
    }

    Function("stopSmsReceiver") {
      stopSmsReceiverInternal()
      mapOf("stopped" to true)
    }

    Function("openUssdDialer") { dialString: String ->
      val context = requireContext()
      val safeString = validateUssdString(dialString)
      val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:${Uri.encode(safeString)}"))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
      mapOf("started" to true, "mode" to "ACTION_DIAL")
    }

    Function("callUssd") { dialString: String, requestedSubscriptionId: Int ->
      val context = requireContext()
      if (context.checkSelfPermission(Manifest.permission.CALL_PHONE) != PackageManager.PERMISSION_GRANTED) {
        throw SecurityException("Phone call permission was not granted")
      }

      val safeString = validateUssdString(dialString)
      val uri = Uri.parse("tel:${Uri.encode(safeString)}")
      val telecomManager = context.getSystemService(android.telecom.TelecomManager::class.java)
      val extras = android.os.Bundle()
      var selectedAccount = false

      if (requestedSubscriptionId >= 0) {
        val phoneAccount = telecomManager?.callCapablePhoneAccounts
          ?.firstOrNull { it.id == requestedSubscriptionId.toString() }
          ?: throw IllegalArgumentException("The selected SIM is not available for outgoing calls")
        extras.putParcelable(android.telecom.TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, phoneAccount)
        selectedAccount = true
      }

      if (telecomManager != null) {
        telecomManager.placeCall(uri, extras)
        mapOf("started" to true, "mode" to "TelecomManager.placeCall", "simSelected" to selectedAccount)
      } else {
        val intent = Intent(Intent.ACTION_CALL, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        mapOf("started" to true, "mode" to "ACTION_CALL", "simSelected" to false)
      }
    }

    OnDestroy {
      stopSmsReceiverInternal()
    }
  }

  private fun requireContext(): Context =
    appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("Android context is not available")

  private fun validateUssdString(value: String): String {
    val normalized = value.trim()
    if (normalized.length !in 3..64 || !Regex("^\\*[0-9*#]+#$").matches(normalized)) {
      throw IllegalArgumentException("Enter a valid USSD string beginning with * and ending with #")
    }
    return normalized
  }

  private fun stopSmsReceiverInternal() {
    val receiver = smsReceiver ?: return
    val context = smsReceiverContext
    try {
      context?.unregisterReceiver(receiver)
    } catch (_: IllegalArgumentException) {
      // The receiver may already have been unregistered by Android.
    } finally {
      smsReceiver = null
      smsReceiverContext = null
    }
  }
}
