package io.github.frozik.smartdialer.core.design.photo

import android.content.Context
import android.graphics.ImageDecoder
import android.net.Uri
import android.util.LruCache
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.IOException
import kotlin.math.max

/** A screenful of rows and then some: a scroll back up draws the photos at once. */
private const val PHOTOS_KEPT = 120

private val photos = LruCache<String, ImageBitmap>(PHOTOS_KEPT)

/** A contact's photo decoded no larger than [size], null until it is read or when it cannot be. */
@Composable
fun rememberContactPhoto(uri: String?, size: Dp): ImageBitmap? {
  val context = LocalContext.current
  val px = with(LocalDensity.current) { size.roundToPx() }
  val key = uri?.let { "$it@$px" }
  val photo by produceState(key?.let(photos::get), key) {
    if (uri != null && value == null) value = withContext(Dispatchers.IO) { decode(context, uri, px) }?.also { photos.put(key, it) }
  }
  return photo
}

private fun decode(context: Context, uri: String, px: Int): ImageBitmap? = try {
  ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, Uri.parse(uri))) { decoder, info, _ ->
    val scale = px.toFloat() / max(info.size.width, info.size.height)
    if (scale < 1f) decoder.setTargetSize((info.size.width * scale).toInt().coerceAtLeast(1), (info.size.height * scale).toInt().coerceAtLeast(1))
  }.asImageBitmap()
} catch (unreadable: IOException) {
  null
} catch (refused: SecurityException) {
  null
}
