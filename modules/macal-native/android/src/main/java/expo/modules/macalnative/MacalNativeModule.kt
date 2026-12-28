package expo.modules.macalnative

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.telephony.SubscriptionManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MacalNativeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MacalNative")

    Function("getDeviceProfile") {
      val context = appContext.reactContext
        ?: throw IllegalStateException("Android context is not available")

      mapOf(
        "manufacturer" to Build.MANUFACTURER,
        "model" to Build.MODEL,
        "androidVersion" to Build.VERSION.RELEASE,
        "apiLevel" to Build.VERSION.SDK_INT,
        "hasTelephony" to context.packageManager.hasSystemFeature(PackageManager.FEATURE_TELEPHONY)
      )
    }

    Function("getSimSubscriptions") {
      val context = appContext.reactContext
        ?: throw IllegalStateException("Android context is not available")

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
  }
}
