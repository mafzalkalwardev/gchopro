package com.gchopro.gateway

object MmsPdu {
    fun sendRequest(to: String, text: String, jpeg: ByteArray, sentAtSeconds: Long): ByteArray {
        val parts = ArrayList<ByteArray>()
        if (text.isNotBlank() && text != "Picture") parts.add(part(0x83, "text.txt", text.toByteArray(Charsets.UTF_8)))
        parts.add(part(0x9E, "image.jpg", jpeg))
        val body = multipart(parts)
        return header(to, sentAtSeconds) + body
    }

    private fun header(to: String, sentAtSeconds: Long): ByteArray {
        val out = ByteArrayOutput()
        out.shortHeader(0x8C, 0x80)
        out.field(0x98)
        out.text("gcho${sentAtSeconds.toString(16)}")
        out.shortHeader(0x8D, 0x92)
        out.field(0x85)
        out.longInteger(sentAtSeconds)
        out.field(0x89)
        out.valueLength(1)
        out.raw(0x81)
        out.field(0x97)
        val address = "$to/TYPE=PLMN".toByteArray(Charsets.US_ASCII)
        out.valueLength(address.size + 2)
        out.raw(0x80)
        out.bytes(address)
        out.raw(0x00)
        out.shortHeader(0x84, 0xA3)
        return out.toByteArray()
    }

    private fun part(contentType: Int, name: String, data: ByteArray): ByteArray {
        val headers = ByteArrayOutput()
        headers.raw(contentType)
        headers.field(0x8E)
        headers.text(name)
        val wrapped = ByteArrayOutput()
        wrapped.uintvar(headers.size())
        wrapped.uintvar(data.size)
        wrapped.bytes(headers.toByteArray())
        wrapped.bytes(data)
        return wrapped.toByteArray()
    }

    private fun multipart(parts: List<ByteArray>): ByteArray {
        val out = ByteArrayOutput()
        out.uintvar(parts.size)
        for (part in parts) out.bytes(part)
        return out.toByteArray()
    }
}

private class ByteArrayOutput {
    private val bytes = ArrayList<Byte>()

    fun raw(value: Int) {
        bytes.add(value.toByte())
    }

    fun bytes(value: ByteArray) {
        for (item in value) bytes.add(item)
    }

    fun field(value: Int) = raw(value)

    fun shortHeader(field: Int, value: Int) {
        raw(field)
        raw(value)
    }

    fun text(value: String) {
        bytes(value.toByteArray(Charsets.US_ASCII))
        raw(0x00)
    }

    fun valueLength(length: Int) {
        if (length < 31) raw(length) else {
            raw(31)
            uintvar(length)
        }
    }

    fun longInteger(value: Long) {
        raw(4)
        raw(((value ushr 24) and 0xff).toInt())
        raw(((value ushr 16) and 0xff).toInt())
        raw(((value ushr 8) and 0xff).toInt())
        raw((value and 0xff).toInt())
    }

    fun uintvar(value: Int) {
        val stack = ArrayList<Int>()
        stack.add(value and 0x7f)
        var rest = value ushr 7
        while (rest > 0) {
            stack.add((rest and 0x7f) or 0x80)
            rest = rest ushr 7
        }
        for (index in stack.size - 1 downTo 0) raw(stack[index])
    }

    fun size() = bytes.size

    fun toByteArray() = bytes.toByteArray()
}
