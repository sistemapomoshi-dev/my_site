package ru.bushikhin.qrcard

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.bushikhin.qrcard.domain.UrlComposer

class UrlComposerTest {
    @Test
    fun normalizesAndValidatesUrls() {
        assertEquals("https://user.github.io/my-site", UrlComposer.normalizeBaseUrl("user.github.io/my-site/"))
        assertEquals("", UrlComposer.normalizeBaseUrl("   "))
        assertTrue(UrlComposer.isValidUrl("https://user.github.io/card"))
        assertTrue(UrlComposer.isValidUrl(""))
        assertFalse(UrlComposer.isValidUrl("not a url with spaces"))
        assertFalse(UrlComposer.isValidUrl("https://."))
        assertFalse(UrlComposer.isValidUrl("https://foo..bar"))
    }

    @Test
    fun composesMainAndCaseUrlsWithUtmToggle() {
        assertEquals(
            "https://user.github.io/my-site/?from=qr",
            UrlComposer.composeCardUrl("user.github.io/my-site/", utmEnabled = true),
        )
        assertEquals(
            "https://user.github.io/my-site/#case=apoz",
            UrlComposer.composeCardUrl("https://user.github.io/my-site", caseSlug = "apoz", utmEnabled = false),
        )
        assertEquals(
            "https://user.github.io/my-site/?from=qr#case=ekvilos",
            UrlComposer.composeCardUrl("https://user.github.io/my-site/", caseSlug = "ekvilos", utmEnabled = true),
        )
        assertEquals(
            "https://user.github.io/?from=qr",
            UrlComposer.composeCardUrl("https://user.github.io", utmEnabled = true),
        )
        assertEquals("", UrlComposer.composeCardUrl("", caseSlug = "sonex"))
    }
}
