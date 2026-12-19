package com.gpsmapcamera

import android.location.Geocoder
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import androidx.core.location.LocationManagerCompat
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Looper
import android.os.Bundle
import android.content.pm.PackageManager
import android.Manifest
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class DeviceAddress(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    private val executor = Executors.newSingleThreadExecutor()
    private val busy = AtomicBoolean(false)
    override fun getName() = "DeviceAddress"

    @ReactMethod
    @Suppress("DEPRECATION")
    fun reverse(latitude: Double, longitude: Double, promise: Promise) {
        if (!Geocoder.isPresent() || !busy.compareAndSet(false,true)) {
            promise.resolve(null)
            return
        }
        executor.execute {
            try {
                val address = Geocoder(reactApplicationContext)
                    .getFromLocation(latitude, longitude, 1)?.firstOrNull()
                promise.resolve(address?.let {
                    Arguments.createMap().apply {
                        putString("formattedAddress", it.getAddressLine(0))
                        putString("city", it.locality ?: it.subAdminArea)
                        putString("country", it.countryName)
                    }
                })
            } catch (_: Exception) {
                promise.resolve(null)
            } finally {
                busy.set(false)
            }
        }
    }
    // Use satellite fixes directly if Google Play location services cannot start.
    @ReactMethod
    fun availability(promise: Promise) {
        val result = Arguments.createMap()
        manager?.let { result.putBoolean("location", LocationManagerCompat.isLocationEnabled(it)) }
        try {
            val network = reactApplicationContext.getSystemService(ConnectivityManager::class.java)
            val caps = network?.getNetworkCapabilities(network.activeNetwork)
            result.putBoolean("internet", caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true)
        } catch (_: SecurityException) {
            // Leave connectivity unknown if policy blocks the check.
        }
        promise.resolve(result)
    }

    private val manager = context.getSystemService(LocationManager::class.java)
    private val listener = object : LocationListener {
        override fun onLocationChanged(location: Location) {
            if (!location.hasAccuracy() || !reactApplicationContext.hasActiveReactInstance()) return
            val result = Arguments.createMap().apply {
                putDouble("lat", location.latitude)
                putDouble("lon", location.longitude)
                putDouble("accuracy", location.accuracy.toDouble())
                putDouble("time", location.time.toDouble())
            }
            reactApplicationContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("gpsCameraSatelliteFix", result)
        }
        override fun onProviderEnabled(provider: String) {}
        override fun onProviderDisabled(provider: String) {}
        @Deprecated("Legacy Android status callback")
        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
    }

    @ReactMethod
    fun startSatellite() {
        if (reactApplicationContext.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) return
        try {
            manager?.requestLocationUpdates(LocationManager.GPS_PROVIDER, 5000L, 0f, listener, Looper.getMainLooper())
        } catch (_: RuntimeException) {
            // The camera still works with no satellite provider or revoked permission.
        }
    }
    @ReactMethod
    fun stopSatellite() {
        try { manager?.removeUpdates(listener) } catch (_: SecurityException) {}
    }

    override fun invalidate() {
        stopSatellite()
        executor.shutdownNow()
        super.invalidate()
    }
}
class AddressPackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
        listOf(DeviceAddress(context), VideoStamp(context), MediaExport(context))
    override fun createViewManagers(context: ReactApplicationContext) =
        emptyList<ViewManager<*, *>>()
}
