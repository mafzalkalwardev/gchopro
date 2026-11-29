package com.gchopro.gateway

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.telecom.Call
import android.telecom.InCallService
import android.telecom.TelecomManager

class CallService : InCallService() {
    override fun onCallAdded(call: Call) {
        current = call
        val screen = Intent(this, InCallActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        startActivity(screen)
    }

    override fun onCallRemoved(call: Call) {
        if (current == call) current = null
    }

    companion object {
        var current: Call? = null

        fun hangup() {
            current?.disconnect()
        }

        fun place(context: Context, number: String, subscriptionId: Int, slotIndex: Int) {
            val intent = Intent(Intent.ACTION_CALL, Uri.parse("tel:${Uri.encode(number)}")).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
                putExtra("subscription", subscriptionId)
                putExtra("com.android.phone.extra.slot", slotIndex)
            }
            if (Build.VERSION.SDK_INT >= 26) {
                val telecom = context.getSystemService(TelecomManager::class.java)
                telecom?.placeCall(intent.data ?: Uri.parse("tel:$number"), intent.extras ?: android.os.Bundle())
            } else {
                context.startActivity(intent)
            }
        }
    }
}
