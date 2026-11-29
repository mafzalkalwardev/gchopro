package com.gchopro.gateway

import android.app.PendingIntent
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.database.Cursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.telephony.SmsManager
import java.io.File
import java.io.FileNotFoundException

object MmsSender {
    fun send(context: Context, dispatch: Dispatch, jpeg: ByteArray): Boolean {
        return try {
            val pdu = MmsPdu.sendRequest(
                dispatch.address,
                dispatch.body,
                jpeg,
                System.currentTimeMillis() / 1000L,
            )
            val name = "out-${dispatch.messageId}.pdu"
            File(context.cacheDir, name).writeBytes(pdu)
            val uri = Uri.parse("content://com.gchopro.gateway.pdu/$name")
            val sent = PendingIntent.getBroadcast(
                context,
                dispatch.messageId.hashCode(),
                Intent(context, SmsStatusReceiver::class.java).apply {
                    action = "com.gchopro.gateway.SMS_SENT"
                    putExtra("messageId", dispatch.messageId)
                    putExtra("partIndex", 0)
                    putExtra("partCount", 1)
                    putExtra("subscriptionId", dispatch.subscriptionId)
                },
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )
            SmsManager.getSmsManagerForSubscriptionId(dispatch.subscriptionId)
                .sendMultimediaMessage(context, uri, null, null, sent)
            Store.rememberSent(context, dispatch.messageId)
            true
        } catch (_: Exception) {
            ReportStore(context).enqueue(
                PendingReport(dispatch.messageId, "failed", 0, 1, dispatch.subscriptionId, -1, "MMS_SEND_FAILED"),
                0,
            )
            false
        }
    }
}

class PduProvider : ContentProvider() {
    override fun onCreate(): Boolean = true

    override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor {
        val name = uri.lastPathSegment ?: throw FileNotFoundException()
        if (!name.startsWith("out-") || !name.endsWith(".pdu")) throw FileNotFoundException()
        val file = File(context?.cacheDir, name)
        if (!file.isFile) throw FileNotFoundException()
        return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
    }

    override fun query(uri: Uri, projection: Array<out String>?, selection: String?, selectionArgs: Array<out String>?, sortOrder: String?): Cursor? = null

    override fun getType(uri: Uri): String = "application/vnd.wap.mms-message"

    override fun insert(uri: Uri, values: ContentValues?): Uri? = null

    override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int = 0

    override fun update(uri: Uri, values: ContentValues?, selection: String?, selectionArgs: Array<out String>?): Int = 0
}
