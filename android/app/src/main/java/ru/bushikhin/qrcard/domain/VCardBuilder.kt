package ru.bushikhin.qrcard.domain

data class VCardFields(
    val lastName: String,
    val firstName: String,
    val fullName: String,
    val role: String,
    val city: String,
    val country: String,
    val phone: String = "",
    val email: String = "",
    val url: String = "",
    val telegram: String = "",
    val max: String = "",
    val profi: String = "",
    val github: String = "",
)

object VCardBuilder {
    fun escape(value: String): String =
        value
            .replace("\\", "\\\\")
            .replace("\r\n", "\\n")
            .replace("\r", "\\n")
            .replace("\n", "\\n")
            .replace(";", "\\;")
            .replace(",", "\\,")

    fun build(fields: VCardFields): String {
        val lines = mutableListOf(
            "BEGIN:VCARD",
            "VERSION:3.0",
        )
        val last = fields.lastName.trim()
        val first = fields.firstName.trim()
        val full = fields.fullName.trim().ifEmpty { "$first $last".trim() }

        lines += "N;CHARSET=UTF-8:${escape(last)};${escape(first)};;;"
        lines += "FN;CHARSET=UTF-8:${escape(full)}"

        if (fields.role.isNotBlank()) {
            lines += "TITLE;CHARSET=UTF-8:${escape(fields.role.trim())}"
        }
        val city = fields.city.trim()
        val country = fields.country.trim()
        if (city.isNotEmpty() || country.isNotEmpty()) {
            lines += "ADR;CHARSET=UTF-8:;;${escape(city)};;;;${escape(country)}"
        }
        if (fields.phone.isNotBlank()) {
            lines += "TEL;TYPE=CELL:${escape(fields.phone.trim())}"
        }
        if (fields.email.isNotBlank()) {
            lines += "EMAIL;TYPE=INTERNET:${escape(fields.email.trim())}"
        }
        val normalizedUrl = UrlComposer.normalizeBaseUrl(fields.url)
        if (normalizedUrl.isNotEmpty()) {
            lines += "URL:$normalizedUrl"
        }

        val notes = mutableListOf<String>()
        if (fields.telegram.isNotBlank()) notes += "TG: ${fields.telegram.trim()}"
        if (fields.max.isNotBlank()) notes += "MAX: ${fields.max.trim()}"
        if (fields.profi.isNotBlank()) notes += "Profi: ${fields.profi.trim()}"
        if (fields.github.isNotBlank()) notes += "GH: ${fields.github.trim()}"
        if (notes.isNotEmpty()) {
            lines += "NOTE;CHARSET=UTF-8:${escape(notes.joinToString(" | "))}"
        }

        lines += "END:VCARD"
        return lines.joinToString("\r\n") + "\r\n"
    }

    fun utf8ByteLength(text: String): Int = text.toByteArray(Charsets.UTF_8).size
}
