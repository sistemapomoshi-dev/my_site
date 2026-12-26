package ru.bushikhin.qrcard.domain

object UrlComposer {
    fun normalizeBaseUrl(raw: String): String {
        val trimmed = raw.trim().trimEnd('/')
        if (trimmed.isEmpty()) return ""
        return if (trimmed.startsWith("http://", ignoreCase = true) ||
            trimmed.startsWith("https://", ignoreCase = true)
        ) {
            trimmed
        } else {
            "https://$trimmed"
        }
    }

    fun isValidUrl(raw: String): Boolean {
        val normalized = normalizeBaseUrl(raw)
        if (normalized.isEmpty()) return true
        return normalized.matches(
            Regex("^https?://[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*(?::\\d{1,5})?(?:/[^\\s]*)?$"),
        )
    }

    fun composeCardUrl(
        baseUrl: String,
        caseSlug: String? = null,
        utmEnabled: Boolean = true,
        utmParam: String = "from=qr",
    ): String {
        val base = normalizeBaseUrl(baseUrl)
        if (base.isEmpty()) return ""
        val withoutHash = base.substringBefore('#')
        val withoutQuery = withoutHash.substringBefore('?')
        val hasQuery = withoutHash.contains('?')
        val pathOnly = withoutQuery.substringAfter("://", "").substringAfter('/', "")
        val hasFileExt = pathOnly.substringAfterLast('/', "").contains('.')
        val pathBase = if (hasQuery || hasFileExt) withoutHash else "$withoutHash/"
        val query = if (utmEnabled && utmParam.isNotBlank()) {
            val sep = if (hasQuery) "&" else "?"
            "$sep${utmParam.trim()}"
        } else {
            ""
        }
        val fragment = if (!caseSlug.isNullOrBlank()) "#case=${caseSlug.trim()}" else ""
        return "$pathBase$query$fragment"
    }
}
