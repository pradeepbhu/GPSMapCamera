package com.gpsmapcamera

import android.graphics.BitmapFactory
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Handler
import android.os.Looper
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.effect.BitmapOverlay
import androidx.media3.effect.OverlayEffect
import androidx.media3.transformer.*
import com.facebook.react.bridge.*
import java.io.File

@androidx.media3.common.util.UnstableApi
class VideoStamp(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "VideoStamp"

    @ReactMethod
    fun dimensions(path: String, promise: Promise) {
        val reader = MediaMetadataRetriever()
        try {
            reader.setDataSource(path)
            val width = reader.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)!!.toInt()
            val height = reader.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)!!.toInt()
            val rotation = reader.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)?.toInt() ?: 0
            promise.resolve(Arguments.createMap().apply {
                putInt("width", if (rotation % 180 == 0) width else height)
                putInt("height", if (rotation % 180 == 0) height else width)
            })
        } catch (error: Exception) {
            promise.reject("dimensions", error)
        } finally {
            reader.release()
        }
    }

    @ReactMethod
    fun exportClip(path: String, overlay: String, output: String, promise: Promise) {
        val bitmap = BitmapFactory.decodeFile(overlay)
            ?: return promise.reject("overlay", "Invalid stamp")
        Handler(Looper.getMainLooper()).post {
            try {
                val effect = OverlayEffect(listOf(BitmapOverlay.createStaticBitmapOverlay(bitmap)))
                val item = EditedMediaItem.Builder(MediaItem.fromUri(Uri.fromFile(File(path))))
                    .setEffects(Effects(emptyList(), listOf(effect))).build()
                Transformer.Builder(context)
                    .setVideoMimeType(MimeTypes.VIDEO_H264)
                    .setAudioMimeType(MimeTypes.AUDIO_AAC)
                    .addListener(object : Transformer.Listener {
                        override fun onCompleted(composition: Composition, result: ExportResult) {
                            promise.resolve(true)
                        }
                        override fun onError(composition: Composition, result: ExportResult, error: ExportException) {
                            promise.reject("export", error)
                        }
                    }).build().start(item, output)
            } catch (error: Exception) {
                promise.reject("export", error)
            }
        }
    }
}
