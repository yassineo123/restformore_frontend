package com.restformore.deviceapps

import android.app.AppOpsManager
import android.app.usage.UsageStatsManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream
import java.util.Calendar

class DeviceAppsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("RestForMoreDeviceApps")

    AsyncFunction("getApps") {
      val ctx = context
      val pm = ctx.packageManager
      var hasUsageAccess = hasUsageAccess(ctx)
      val usage = if (hasUsageAccess) {
        try {
          val start = Calendar.getInstance().apply {
            add(Calendar.DAY_OF_YEAR, -6)
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
          }.timeInMillis
          val manager = ctx.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
          (manager.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, start, System.currentTimeMillis()) ?: emptyList())
            .groupBy { it.packageName }
            .mapValues { (_, entries) -> entries.sumOf { it.totalTimeInForeground.coerceAtLeast(0L) } }
        } catch (_: SecurityException) {
          hasUsageAccess = false
          emptyMap<String, Long>()
        }
      } else emptyMap<String, Long>()

      // Include installed apps with a launcher entry, including preinstalled apps.
      // Services without an app icon and apps in other user/work profiles are not returned.
      val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
      @Suppress("DEPRECATION")
      val activities = pm.queryIntentActivities(intent, 0)
      val apps = activities.distinctBy { it.activityInfo.packageName }.map { activity ->
        val info = activity.activityInfo.applicationInfo
        mapOf(
          "id" to info.packageName,
          "name" to pm.getApplicationLabel(info).toString(),
          "usageMs" to (usage[info.packageName] ?: 0L).toDouble(),
          "icon" to iconData(pm, info)
        )
      }
      mapOf("apps" to apps, "hasUsageAccess" to hasUsageAccess)
    }

    AsyncFunction("openUsageAccessSettings") {
      val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS, Uri.parse("package:${context.packageName}"))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      try {
        context.startActivity(intent)
      } catch (_: ActivityNotFoundException) {
        context.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }.runOnQueue(Queues.MAIN)
  }

  private fun hasUsageAccess(ctx: Context): Boolean {
    val manager = ctx.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      manager.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName)
    } else {
      @Suppress("DEPRECATION")
      manager.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName)
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }

  private fun iconData(pm: PackageManager, info: ApplicationInfo): String? {
    return try {
      val drawable = pm.getApplicationIcon(info)
      val bitmap = Bitmap.createBitmap(72, 72, Bitmap.Config.ARGB_8888)
      try {
        drawable.setBounds(0, 0, 72, 72)
        drawable.draw(Canvas(bitmap))
        val output = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, output)
        "data:image/png;base64," + Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP)
      } finally {
        bitmap.recycle()
      }
    } catch (_: Exception) {
      null
    }
  }
}
