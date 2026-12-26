package ru.bushikhin.qrcard

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.bushikhin.qrcard.domain.VCardBuilder
import ru.bushikhin.qrcard.domain.VCardFields

class VCardBuilderTest {
    @Test
    fun buildsValidUtf8VCard30AndOmitsEmptyFields() {
        val text = VCardBuilder.build(
            VCardFields(
                lastName = "Бушихин",
                firstName = "Андрей",
                fullName = "Андрей Бушихин",
                role = "Сайты, боты; приложения",
                city = "Ярославль",
                country = "Россия",
            ),
        )
        assertTrue(text.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n"))
        assertTrue(text.contains("N;CHARSET=UTF-8:Бушихин;Андрей;;;\r\n"))
        assertTrue(text.contains("TITLE;CHARSET=UTF-8:Сайты\\, боты\\; приложения\r\n"))
        assertFalse(text.contains("TEL;"))
        assertFalse(text.contains("EMAIL;"))
        assertFalse(text.contains("URL:"))
        assertTrue(text.endsWith("END:VCARD\r\n"))
        assertTrue(VCardBuilder.utf8ByteLength(text) <= 450)
    }

    @Test
    fun includesOptionalFieldsAndStaysCompact() {
        val text = VCardBuilder.build(
            VCardFields(
                lastName = "Бушихин",
                firstName = "Андрей",
                fullName = "Андрей Бушихин",
                role = "Сайты, боты, приложения",
                city = "Ярославль",
                country = "Россия",
                phone = "+7 900 000-00-00",
                email = "hi@example.org",
                url = "example.org/card",
                telegram = "@demo_user",
            ),
        )
        assertTrue(text.contains("TEL;TYPE=CELL:+7 900 000-00-00\r\n"))
        assertTrue(text.contains("EMAIL;TYPE=INTERNET:hi@example.org\r\n"))
        assertTrue(text.contains("URL:https://example.org/card\r\n"))
        assertTrue(text.contains("TG: @demo_user"))
        assertTrue(VCardBuilder.utf8ByteLength(text) <= 450)
    }
}
