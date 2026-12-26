package ru.bushikhin.qrcard

import com.google.zxing.BinaryBitmap
import com.google.zxing.DecodeHintType
import com.google.zxing.LuminanceSource
import com.google.zxing.MultiFormatReader
import com.google.zxing.common.BitMatrix
import com.google.zxing.common.HybridBinarizer
import org.junit.Assert.assertEquals
import org.junit.Test
import ru.bushikhin.qrcard.domain.QrGenerator
import ru.bushikhin.qrcard.domain.UrlComposer
import ru.bushikhin.qrcard.domain.VCardBuilder
import ru.bushikhin.qrcard.domain.VCardFields

private class BitMatrixLuminanceSource(private val matrix: BitMatrix) :
    LuminanceSource(matrix.width, matrix.height) {
    override fun getRow(y: Int, row: ByteArray?): ByteArray {
        val out = if (row == null || row.size < width) ByteArray(width) else row
        for (x in 0 until width) {
            out[x] = if (matrix.get(x, y)) 0x00.toByte() else 0xFF.toByte()
        }
        return out
    }

    override fun getMatrix(): ByteArray {
        val out = ByteArray(width * height)
        for (y in 0 until height) {
            val offset = y * width
            for (x in 0 until width) {
                out[offset + x] = if (matrix.get(x, y)) 0x00.toByte() else 0xFF.toByte()
            }
        }
        return out
    }
}

class QrRoundtripTest {
    private fun roundtrip(payload: String): String {
        val matrix = QrGenerator.encodeMatrix(payload, size = 512, margin = 2)
        val bitmap = BinaryBitmap(HybridBinarizer(BitMatrixLuminanceSource(matrix)))
        val result = MultiFormatReader().decode(
            bitmap,
            mapOf(DecodeHintType.CHARACTER_SET to "UTF-8"),
        )
        return result.text
    }

    @Test
    fun roundtripsMainUrlCaseLinkAndRussianVCard() {
        val mainUrl = UrlComposer.composeCardUrl("https://user.github.io/my-site", utmEnabled = true)
        assertEquals(mainUrl, roundtrip(mainUrl))

        val caseUrl = UrlComposer.composeCardUrl("https://user.github.io/my-site", caseSlug = "apoz", utmEnabled = true)
        assertEquals(caseUrl, roundtrip(caseUrl))

        val vcard = VCardBuilder.build(
            VCardFields(
                lastName = "Бушихин",
                firstName = "Андрей",
                fullName = "Андрей Бушихин",
                role = "Сайты, боты, приложения и ИИ-инструменты",
                city = "Ярославль",
                country = "Россия",
                url = "https://user.github.io/my-site",
            ),
        )
        assertEquals(vcard, roundtrip(vcard))
    }
}
