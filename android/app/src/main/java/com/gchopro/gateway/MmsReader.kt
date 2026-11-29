package com.gchopro.gateway

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.provider.Telephony
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream

object MmsReader {
    fun readNew(context: Context): JSONArray {
        val rows = JSONArray()
        val last = Store.lastMmsId(context)
        val first = last == 0L
        val cursor = context.contentResolver.query(
            Uri.parse("content://mms/inbox"),
            arrayOf(Telephony.Mms._ID, Telephony.Mms.DATE, Telephony.Mms.SUBSCRIPTION_ID),
            if (first) null else "${Telephony.Mms._ID} > ?",
            if (first) null else arrayOf(last.toString()),
            if (first) "${Telephony.Mms._ID} DESC" else "${Telephony.Mms._ID} ASC",
        ) ?: return rows
        var advanced = last
        cursor.use {
            val idCol = it.getColumnIndexOrThrow(Telephony.Mms._ID)
            val dateCol = it.getColumnIndexOrThrow(Telephony.Mms.DATE)
            val subCol = it.getColumnIndex(Telephony.Mms.SUBSCRIPTION_ID)
            if (!it.moveToNext()) return rows
            val id = it.getLong(idCol)
            advanced = id
            val address = address(context, id)
            if (address != null) {
                val picture = picture(context, id)
                val whenSeconds = it.getLong(dateCol)
                val received = if (whenSeconds > 10_000_000_000L) whenSeconds else whenSeconds * 1000L
                val row = JSONObject()
                    .put("providerId", "m:$id")
                    .put("subscriptionId", if (subCol >= 0) it.getInt(subCol) else -1)
                    .put("address", address)
                    .put("body", picture?.text ?: "")
                    .put("direction", "in")
                    .put("receivedAt", java.time.Instant.ofEpochMilli(received).toString())
                if (picture != null) {
                    row.put("mediaType", "image/jpeg")
                    row.put("media", picture.jpeg)
                }
                if (picture != null || row.getString("body").isNotBlank()) rows.put(row)
            }
        }
        if (advanced > last) Store.setLastMmsId(context, advanced)
        return rows
    }

    private data class Picture(val text: String, val jpeg: String)

    private fun address(context: Context, id: Long): String? {
        val cursor = context.contentResolver.query(
            Uri.parse("content://mms/$id/addr"),
            arrayOf(Telephony.Mms.Addr.ADDRESS, Telephony.Mms.Addr.TYPE),
            null,
            null,
            null,
        ) ?: return null
        cursor.use {
            val addressCol = it.getColumnIndexOrThrow(Telephony.Mms.Addr.ADDRESS)
            val typeCol = it.getColumnIndexOrThrow(Telephony.Mms.Addr.TYPE)
            while (it.moveToNext()) {
                if (it.getInt(typeCol) != 137) continue
                val value = it.getString(addressCol) ?: continue
                if (value.isBlank() || value == "insert-address-token") continue
                return value
            }
        }
        return null
    }

    private fun picture(context: Context, id: Long): Picture? {
        val cursor = context.contentResolver.query(
            Uri.parse("content://mms/part"),
            arrayOf(Telephony.Mms.Part._ID, Telephony.Mms.Part.CONTENT_TYPE, Telephony.Mms.Part.TEXT),
            "${Telephony.Mms.Part.MSG_ID} = ?",
            arrayOf(id.toString()),
            null,
        ) ?: return null
        var text = ""
        var jpeg: String? = null
        cursor.use {
            val idCol = it.getColumnIndexOrThrow(Telephony.Mms.Part._ID)
            val typeCol = it.getColumnIndexOrThrow(Telephony.Mms.Part.CONTENT_TYPE)
            val textCol = it.getColumnIndex(Telephony.Mms.Part.TEXT)
            while (it.moveToNext()) {
                val type = it.getString(typeCol) ?: continue
                if (type.startsWith("text/") && textCol >= 0) {
                    val partText = it.getString(textCol)
                    if (!partText.isNullOrBlank()) text = partText
                }
                if (jpeg == null && type.startsWith("image/")) {
                    jpeg = jpeg(context, it.getLong(idCol))
                }
            }
        }
        val encoded = jpeg ?: return null
        return Picture(text, encoded)
    }

    private fun jpeg(context: Context, partId: Long): String? {
        val stream = context.contentResolver.openInputStream(Uri.parse("content://mms/part/$partId")) ?: return null
        val bitmap = stream.use { BitmapFactory.decodeStream(it) } ?: return null
        val longest = maxOf(bitmap.width, bitmap.height).coerceAtLeast(1)
        val scale = minOf(1f, 1280f / longest)
        val width = maxOf(1, (bitmap.width * scale).toInt())
        val height = maxOf(1, (bitmap.height * scale).toInt())
        val scaled = if (scale < 1f) Bitmap.createScaledBitmap(bitmap, width, height, true) else bitmap
        val out = ByteArrayOutputStream()
        var quality = 72
        scaled.compress(Bitmap.CompressFormat.JPEG, quality, out)
        while (out.size() > 350_000 && quality > 40) {
            quality -= 10
            out.reset()
            scaled.compress(Bitmap.CompressFormat.JPEG, quality, out)
        }
        if (scaled !== bitmap) scaled.recycle()
        if (out.size() > 500_000) return null
        return android.util.Base64.encodeToString(out.toByteArray(), android.util.Base64.NO_WRAP)
    }
}
