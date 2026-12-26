package ru.bushikhin.qrcard.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object EditorialColors {
    val PaperBg = Color(0xFFF6F4EF)
    val Surface = Color(0xFFFFFFFF)
    val SurfaceMuted = Color(0xFFEFECE5)
    val Border = Color(0xFFE2DDD3)
    val BorderStrong = Color(0xFFC9C2B5)
    val Ink = Color(0xFF17191C)
    val InkMuted = Color(0xFF555B63)
    val Accent = Color(0xFFB84A27)
    val AccentText = Color(0xFF9E3C1D)
    val AccentSoft = Color(0xFFF4E6DF)
}

private val LightScheme = lightColorScheme(
    primary = EditorialColors.Accent,
    onPrimary = Color.White,
    secondary = EditorialColors.Ink,
    onSecondary = Color.White,
    background = EditorialColors.PaperBg,
    onBackground = EditorialColors.Ink,
    surface = EditorialColors.Surface,
    onSurface = EditorialColors.Ink,
    surfaceVariant = EditorialColors.SurfaceMuted,
    onSurfaceVariant = EditorialColors.InkMuted,
    outline = EditorialColors.BorderStrong,
    outlineVariant = EditorialColors.Border,
)

private val AppTypography = Typography(
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 21.sp,
        lineHeight = 26.sp,
        color = EditorialColors.Ink,
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 17.sp,
        lineHeight = 22.sp,
        color = EditorialColors.Ink,
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        color = EditorialColors.InkMuted,
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp,
    ),
)

@Composable
fun QrCardTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LightScheme,
        typography = AppTypography,
        content = content,
    )
}
