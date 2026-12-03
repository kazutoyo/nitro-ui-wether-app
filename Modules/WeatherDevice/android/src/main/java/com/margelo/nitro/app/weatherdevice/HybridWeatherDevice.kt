package com.margelo.nitro.app.weatherdevice

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Geocoder
import android.location.LocationListener
import android.location.LocationManager
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.activity.result.contract.ActivityResultContracts
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget

import com.margelo.nitro.core.Promise
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer
import java.lang.ref.WeakReference

object WeatherDeviceInitializer : NitroActivityInitializer {
  private var host = WeakReference<NitroActivity>(null)
  val activity: NitroActivity
    get() = checkNotNull(host.get()) { "Weather requires an active Activity" }

  private const val coarse = Manifest.permission.ACCESS_COARSE_LOCATION
  private const val fine = Manifest.permission.ACCESS_FINE_LOCATION
  private var waiting: Promise<String>? = null
  private lateinit var ask: () -> Unit
  private var pendingRoute: String? = null
  private var routeListener: Callback<(String) -> Unit>? = null

  override fun onCreate(activity: NitroActivity) {
    host = WeakReference(activity)
    if (routeListener == null) acceptRoute(activity.intent)
    activity.addOnNewIntentListener(::acceptRoute)
    val launcher = activity.registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
      val result = when {
        granted() -> "granted"
        activity.shouldShowRequestPermissionRationale(coarse) -> "ask"
        else -> "denied"
      }
      waiting?.resolve(result)
      waiting = null
    }
    ask = { launcher.launch(arrayOf(coarse, fine)) }
  }

  private fun acceptRoute(intent: Intent) {
    val uri = intent.data ?: return
    if (uri.scheme != "nitroweather") return
    val path = "/" + (uri.host ?: "") + (uri.path ?: "")
    routeListener?.callAndForget(path) ?: run { pendingRoute = path }
  }

  fun listen(listener: Callback<(String) -> Unit>?) {
    routeListener = listener
    if (listener != null) {
      val pending = pendingRoute
      pendingRoute = null
      pending?.let { listener.callAndForget(it) }
    }
  }

  fun granted() = activity.checkSelfPermission(coarse) == PackageManager.PERMISSION_GRANTED
  fun precise() = activity.checkSelfPermission(fine) == PackageManager.PERMISSION_GRANTED

  fun requestPermission(): Promise<String> {
    if (granted()) return Promise.resolved("granted")
    waiting?.let { return it }
    val promise = Promise<String>()
    waiting = promise
    ask()
    return promise
  }
}

class HybridWeatherDevice : HybridWeatherDeviceSpec() {
  private val activity get() = WeatherDeviceInitializer.activity
  private val prefs get() = activity.getSharedPreferences("weather", Context.MODE_PRIVATE)

  override fun language(): String = activity.resources.configuration.locales[0].toLanguageTag()

  override fun requestPermission(): Promise<String> = WeatherDeviceInitializer.requestPermission()

  @SuppressLint("MissingPermission")
  override fun currentPosition(): Promise<Coordinates> {
    val result = Promise<Coordinates>()
    try {
      check(WeatherDeviceInitializer.granted()) { "Location access is off" }
      val manager = activity.getSystemService(LocationManager::class.java)
      val enabled = manager.getProviders(true)
      val providers = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
        .filter { it in enabled && (it != LocationManager.GPS_PROVIDER || WeatherDeviceInitializer.precise()) }
      val provider = providers.firstOrNull() ?: error("Location is unavailable")
      val cached = providers.mapNotNull { manager.getLastKnownLocation(it) }.maxByOrNull { it.elapsedRealtimeNanos }
      if (cached != null) {
        return Promise.resolved(Coordinates(cached.latitude, cached.longitude))
      }

      val handler = Handler(Looper.getMainLooper())
      lateinit var listener: LocationListener
      val timeout = Runnable {
        manager.removeUpdates(listener)
        result.reject(IllegalStateException("Cannot get the location"))
      }
      listener = LocationListener { position ->
        handler.removeCallbacks(timeout)
        manager.removeUpdates(listener)
        result.resolve(Coordinates(position.latitude, position.longitude))
      }
      manager.requestLocationUpdates(provider, 0L, 0f, listener, Looper.getMainLooper())
      handler.postDelayed(timeout, 15_000L)
    } catch (error: Exception) {
      result.reject(error)
    }
    return result
  }

  @Suppress("DEPRECATION")
  override fun placeName(coords: Coordinates): Promise<String?> {
    val geocoder = Geocoder(activity.applicationContext, activity.resources.configuration.locales[0])
    return Promise.async {
      val address = geocoder.getFromLocation(coords.latitude, coords.longitude, 1)?.firstOrNull()
      address?.locality ?: address?.subAdminArea ?: address?.adminArea
    }
  }

  override fun openSettings() {
    activity.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", activity.packageName, null)))
  }

  override fun setRouteListener(listener: Callback<(String) -> Unit>?) {
    WeatherDeviceInitializer.listen(listener)
  }

  override fun readFavorites(): String = prefs.getString("favorites", "[]") ?: "[]"

  override fun saveFavorites(json: String) {
    prefs.edit().putString("favorites", json).apply()
  }

  companion object : HybridWeatherDeviceSpec.Companion {
    override fun constructor() = HybridWeatherDevice()
  }
}
