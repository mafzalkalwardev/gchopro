package com.gchopro.gateway

import android.app.Activity
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class InCallActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val layout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val title = TextView(this).apply {
            text = "Call on this phone"
            textSize = 24f
        }
        val hangup = Button(this).apply {
            text = "Hang up"
            setOnClickListener {
                CallService.hangup()
                finish()
            }
        }
        layout.addView(title)
        layout.addView(hangup)
        setContentView(layout)
    }
}
