package ru.bushikhin.qrcard.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.bushikhin.qrcard.data.AppSettings
import ru.bushikhin.qrcard.data.CustomQrCard
import ru.bushikhin.qrcard.data.QrCardItem
import ru.bushikhin.qrcard.domain.UrlComposer
import ru.bushikhin.qrcard.domain.VCardBuilder
import ru.bushikhin.qrcard.ui.theme.EditorialColors
import java.util.UUID

@Composable
fun SettingsScreen(
    initial: AppSettings,
    allCards: List<QrCardItem>,
    onSave: (AppSettings) -> Unit,
    onReset: () -> Unit,
    onBack: () -> Unit,
) {
    var baseUrl by remember(initial) { mutableStateOf(initial.baseUrl) }
    var utmEnabled by remember(initial) { mutableStateOf(initial.utmEnabled) }
    var autoBrightness by remember(initial) { mutableStateOf(initial.autoBrightness) }
    var hiddenIds by remember(initial) { mutableStateOf(initial.hiddenIds) }
    var customCards by remember(initial) { mutableStateOf(initial.customCards) }
    var vcard by remember(initial) { mutableStateOf(initial.vcard) }

    var newChip by remember { mutableStateOf("") }
    var newTitle by remember { mutableStateOf("") }
    var newUrl by remember { mutableStateOf("") }

    val urlValid = UrlComposer.isValidUrl(baseUrl)
    val previewUrl = UrlComposer.composeCardUrl(baseUrl, utmEnabled = utmEnabled)
    val vcardBytes = VCardBuilder.utf8ByteLength(VCardBuilder.build(vcard.copy(url = baseUrl)))

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EditorialColors.PaperBg)
            .safeDrawingPadding(),
    ) {
        // Top header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Назад", tint = EditorialColors.Ink)
            }
            Text(
                text = "Настройки QR-визитки",
                fontWeight = FontWeight.Bold,
                fontSize = 18.sp,
                color = EditorialColors.Ink,
                modifier = Modifier.weight(1f),
            )
            Button(
                onClick = {
                    onSave(
                        AppSettings(
                            baseUrl = UrlComposer.normalizeBaseUrl(baseUrl),
                            utmEnabled = utmEnabled,
                            autoBrightness = autoBrightness,
                            hiddenIds = hiddenIds,
                            customCards = customCards,
                            vcard = vcard,
                        ),
                    )
                },
                enabled = urlValid,
                colors = ButtonDefaults.buttonColors(containerColor = EditorialColors.Accent),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.padding(end = 8.dp),
            ) {
                Text("Сохранить")
            }
        }
        HorizontalDivider(color = EditorialColors.Border)

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            SectionCard("Адрес сайта") {
                OutlinedTextField(
                    value = baseUrl,
                    onValueChange = { baseUrl = it },
                    label = { Text("Базовый URL (без / в конце)") },
                    placeholder = { Text("https://user.github.io/my-site") },
                    isError = !urlValid,
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Text(
                    text = if (!urlValid) {
                        "Проверьте формат адреса (пример: https://user.github.io/my-site)"
                    } else if (previewUrl.isNotEmpty()) {
                        "Превью: $previewUrl"
                    } else {
                        "Пока пусто — можно указать позже без пересборки APK."
                    },
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.5.sp,
                    color = if (!urlValid) EditorialColors.Accent else EditorialColors.InkMuted,
                )
                ToggleRow(
                    title = "Добавлять метку ?from=qr",
                    subtitle = "Помогает видеть переходы с живых встреч",
                    checked = utmEnabled,
                    onCheckedChange = { utmEnabled = it },
                )
                ToggleRow(
                    title = "Автояркость при показе QR",
                    subtitle = "Поднимает яркость окна, возвращает при сворачивании",
                    checked = autoBrightness,
                    onCheckedChange = { autoBrightness = it },
                )
            }

            SectionCard("Видимость карточек") {
                allCards.filter { it.canHide }.forEach { card ->
                    val visible = card.id !in hiddenIds
                    ToggleRow(
                        title = card.title,
                        subtitle = card.chip,
                        checked = visible,
                        onCheckedChange = { show ->
                            hiddenIds = if (show) hiddenIds - card.id else hiddenIds + card.id
                        },
                    )
                }
            }

            SectionCard("Добавить свою QR-карточку") {
                OutlinedTextField(
                    value = newChip,
                    onValueChange = { newChip = it },
                    label = { Text("Короткое имя (чип)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = newTitle,
                    onValueChange = { newTitle = it },
                    label = { Text("Заголовок карточки") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = newUrl,
                    onValueChange = { newUrl = it },
                    label = { Text("Ссылка https://...") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedButton(
                    onClick = {
                        val normalized = UrlComposer.normalizeBaseUrl(newUrl)
                        if (newTitle.isNotBlank() && normalized.isNotBlank() && UrlComposer.isValidUrl(normalized)) {
                            customCards = customCards + CustomQrCard(
                                id = UUID.randomUUID().toString().take(8),
                                chip = newChip.trim().ifBlank { newTitle.trim().take(12) },
                                title = newTitle.trim(),
                                url = normalized,
                            )
                            newChip = ""
                            newTitle = ""
                            newUrl = ""
                        }
                    },
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Добавить карточку")
                }

                customCards.forEach { custom ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(custom.title, fontWeight = FontWeight.Medium, fontSize = 14.sp, color = EditorialColors.Ink)
                            Text(custom.url, fontFamily = FontFamily.Monospace, fontSize = 11.sp, color = EditorialColors.InkMuted)
                        }
                        IconButton(onClick = { customCards = customCards.filterNot { it.id == custom.id } }) {
                            Icon(Icons.Outlined.DeleteOutline, contentDescription = "Удалить", tint = EditorialColors.Accent)
                        }
                    }
                }
            }

            SectionCard("Офлайн-контакт (vCard 3.0)") {
                Text(
                    text = "Размер QR-строки: $vcardBytes байт (рекомендуется ≤ 450 байт). Телефон хранится только на этом устройстве.",
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.5.sp,
                    color = if (vcardBytes > 450) EditorialColors.Accent else EditorialColors.InkMuted,
                )
                OutlinedTextField(
                    value = vcard.fullName,
                    onValueChange = { vcard = vcard.copy(fullName = it) },
                    label = { Text("Полное имя") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = vcard.role,
                    onValueChange = { vcard = vcard.copy(role = it) },
                    label = { Text("Коротко о работе") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = vcard.phone,
                    onValueChange = { vcard = vcard.copy(phone = it) },
                    label = { Text("Телефон (только в офлайн QR, необязательно)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = vcard.email,
                    onValueChange = { vcard = vcard.copy(email = it) },
                    label = { Text("Email") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = vcard.telegram,
                    onValueChange = { vcard = vcard.copy(telegram = it) },
                    label = { Text("Telegram (@handle или ссылка)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = vcard.max,
                    onValueChange = { vcard = vcard.copy(max = it) },
                    label = { Text("MAX") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = vcard.profi,
                    onValueChange = { vcard = vcard.copy(profi = it) },
                    label = { Text("Профи.ру") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = vcard.github,
                    onValueChange = { vcard = vcard.copy(github = it) },
                    label = { Text("GitHub") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            TextButton(
                onClick = onReset,
                modifier = Modifier.align(Alignment.CenterHorizontally),
            ) {
                Text("Сбросить к исходным значениям", color = EditorialColors.AccentText)
            }

            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
private fun SectionCard(
    title: String,
    content: @Composable () -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = Color.White,
        border = BorderStroke(1.dp, EditorialColors.Border),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = title,
                fontWeight = FontWeight.Bold,
                fontSize = 15.5.sp,
                color = EditorialColors.Ink,
            )
            content()
        }
    }
}

@Composable
private fun ToggleRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(text = title, fontSize = 14.sp, fontWeight = FontWeight.Medium, color = EditorialColors.Ink)
            Text(text = subtitle, fontSize = 12.sp, color = EditorialColors.InkMuted)
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
