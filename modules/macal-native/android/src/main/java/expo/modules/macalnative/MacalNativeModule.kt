package expo.modules.macalnative

import android.os.Build
import android.content.pm.PackageManager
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
  }
}