package com.gpsmapcamera

import android.content.ClipData
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.core.content.FileProvider
import com.facebook.react.bridge.*
import java.io.File
import java.util.concurrent.Executors

class CaptureProvider : FileProvider()

class MediaExport(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "MediaExport"
    override fun getConstants(): Map<String, Any> = mapOf("debugBuild" to BuildConfig.DEBUG)
    private val worker = Executors.newSingleThreadExecutor()

    private fun capture(path: String): File {
        val file = File(path).canonicalFile
        val media = file.parentFile == context.filesDir.canonicalFile &&
            Regex("[0-9]+(-original)?[.](jpg|mp4)").matches(file.name)
        val report = file.parentFile == context.cacheDir.canonicalFile &&
            file.name.startsWith("FieldReport") && file.extension == "pdf"
        require((media || report) && file.isFile && file.length() > 0) { "File unavailable" }
        return file
    }

    @ReactMethod
    fun share(paths: ReadableArray, mime: String, promise: Promise) {
        try {
            val files = ArrayList<Uri>()
            for (i in 0 until paths.size()) {
                val file = capture(requireNotNull(paths.getString(i)))
                files.add(FileProvider.getUriForFile(context, context.packageName + ".captures", file))
            }
            require(files.isNotEmpty())
            val single = files.size == 1
            val send = Intent(if (single) Intent.ACTION_SEND else Intent.ACTION_SEND_MULTIPLE)
            send.type = mime
            if (single) send.putExtra(Intent.EXTRA_STREAM, files.first())
            else send.putParcelableArrayListExtra(Intent.EXTRA_STREAM, files)
            val clip = ClipData.newUri(context.contentResolver, "GPS Map Camera", files.first())
            files.drop(1).forEach { clip.addItem(ClipData.Item(it)) }
            send.clipData = clip
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            context.runOnUiQueueThread {
                try {
                    val activity = requireNotNull(context.currentActivity)
                    activity.startActivity(Intent.createChooser(send, "Share"))
                    promise.resolve(true)
                } catch (e: Exception) { promise.reject("chooser", e) }
            }
        } catch (e: Exception) { promise.reject("share", e) }
    }

    @ReactMethod
    fun savePhoto(path: String, promise: Promise) {
        worker.execute {
            try {
                val file = capture(path)
                require(file.extension == "jpg")
                val resolver = context.contentResolver
                val values = ContentValues().apply {
                    put(MediaStore.Images.Media.DISPLAY_NAME, "GPS_" + file.name)
                    put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
                    if (Build.VERSION.SDK_INT >= 29) {
                        put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/GPS Map Camera")
                        put(MediaStore.Images.Media.IS_PENDING, 1)
                    }
                }
                val uri = requireNotNull(resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values))
                try {
                    requireNotNull(resolver.openOutputStream(uri)).use { out ->
                        file.inputStream().use { input -> check(input.copyTo(out) == file.length()) }
                    }
                    if (Build.VERSION.SDK_INT >= 29) {
                        values.clear()
                        values.put(MediaStore.Images.Media.IS_PENDING, 0)
                        check(resolver.update(uri, values, null, null) > 0)
                    }
                    promise.resolve(uri.toString())
                } catch (e: Exception) {
                    resolver.delete(uri, null, null)
                    throw e
                }
            } catch (e: Exception) { promise.reject("gallery", e) }
        }
    }

    override fun invalidate() {
        worker.shutdown()
        super.invalidate()
    }
}
