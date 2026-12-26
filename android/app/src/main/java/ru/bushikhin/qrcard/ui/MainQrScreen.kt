package ru.bushikhin.qrcard.ui

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.WindowManager
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BrightnessHigh
import androidx.compose.material.icons.outlined.BrightnessMedium
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.OpenInBrowser
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import android.graphics.Bitmap
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.launch
import ru.bushikhin.qrcard.data.AppSettings
import ru.bushikhin.qrcard.data.QrCardItem
import ru.bushikhin.qrcard.domain.QrGenerator
import ru.bushikhin.qrcard.ui.theme.EditorialColors

@Composable
fun MainQrScreen(
    monogram: String,
    cards: List<QrCardItem>,
    settings: AppSettings,
    onToggleBrightness: () -> Unit,
    onOpenSettings: () -> Unit,
) {
    val context = LocalContext.current
    val activity = context as? Activity
    val lifecycleOwner = LocalLifecycleOwner.current
    val scope = rememberCoroutineScope()

    // Window-only auto-brightness (requires ZERO system permissions)
    DisposableEffect(activity, lifecycleOwner, settings.autoBrightness) {
        fun applyBrightness(high: Boolean) {
            val win = activity?.window ?: return
            val lp = win.attributes
            lp.screenBrightness = if (high) 0.92f else WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
            win.attributes = lp
        }

        applyBrightness(settings.autoBrightness)

        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> applyBrightness(settings.autoBrightness)
                Lifecycle.Event.ON_PAUSE -> applyBrightness(false)
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            applyBrightness(false)
        }
    }

    val safeCards = cards.ifEmpty {
        listOf(
            QrCardItem.VCard(payload = "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Андрей Бушихин\r\nEND:VCARD\r\n"),
        )
    }
    val pagerState = rememberPagerState(pageCount = { safeCards.size })
    val chipListState = rememberLazyListState()

    LaunchedEffect(pagerState.currentPage) {
        chipListState.animateScrollToItem(pagerState.currentPage)
    }

    val currentCard = safeCards[pagerState.currentPage.coerceIn(0, safeCards.lastIndex)]

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EditorialColors.PaperBg)
            .safeDrawingPadding()
            .padding(horizontal = 16.dp, vertical = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        // Top bar
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Surface(
                shape = RoundedCornerShape(8.dp),
                color = EditorialColors.Surface,
                border = BorderStroke(1.5.dp, EditorialColors.Ink),
                modifier = Modifier.size(36.dp),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Text(
                        text = monogram,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                        color = EditorialColors.Ink,
                    )
                }
            }
            Spacer(modifier = Modifier.width(10.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Моя визитка",
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 15.sp,
                    color = EditorialColors.Ink,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = "${pagerState.currentPage + 1} / ${safeCards.size} · офлайн QR",
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.5.sp,
                    color = EditorialColors.AccentText,
                )
            }
            IconButton(onClick = onToggleBrightness) {
                Icon(
                    imageVector = if (settings.autoBrightness) Icons.Outlined.BrightnessHigh else Icons.Outlined.BrightnessMedium,
                    contentDescription = "Автояркость",
                    tint = if (settings.autoBrightness) EditorialColors.AccentText else EditorialColors.InkMuted,
                )
            }
            IconButton(onClick = onOpenSettings) {
                Icon(
                    imageVector = Icons.Outlined.Settings,
                    contentDescription = "Настройки",
                    tint = EditorialColors.Ink,
                )
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Main swipeable QR plate
        HorizontalPager(
            state = pagerState,
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            contentPadding = PaddingValues(horizontal = 4.dp),
            pageSpacing = 14.dp,
        ) { page ->
            val card = safeCards[page]
            QrPlateCard(
                card = card,
                onOpenSettings = onOpenSettings,
            )
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Quick 1-tap chips
        LazyRow(
            state = chipListState,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            contentPadding = PaddingValues(horizontal = 2.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            itemsIndexed(safeCards) { idx, card ->
                val selected = idx == pagerState.currentPage
                Surface(
                    shape = RoundedCornerShape(99.dp),
                    color = if (selected) EditorialColors.Ink else EditorialColors.Surface,
                    border = BorderStroke(
                        1.dp,
                        if (selected) EditorialColors.Ink else EditorialColors.BorderStrong,
                    ),
                    modifier = Modifier.clickable {
                        scope.launch { pagerState.animateScrollToPage(idx) }
                    },
                ) {
                    Text(
                        text = card.chip,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Medium,
                        color = if (selected) Color.White else EditorialColors.Ink,
                        modifier = Modifier.padding(horizontal = 13.dp, vertical = 8.dp),
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        // Action row
        val hasPayload = currentCard.payload.isNotBlank()
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Button(
                onClick = {
                    val shareIntent = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_SUBJECT, currentCard.title)
                        putExtra(Intent.EXTRA_TEXT, currentCard.payload)
                    }
                    context.startActivity(Intent.createChooser(shareIntent, "Поделиться"))
                },
                enabled = hasPayload,
                colors = ButtonDefaults.buttonColors(
                    containerColor = EditorialColors.Accent,
                    contentColor = Color.White,
                ),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                    .weight(1.2f)
                    .height(48.dp),
            ) {
                Icon(Icons.Outlined.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Поделиться", fontSize = 14.sp, maxLines = 1)
            }

            OutlinedButton(
                onClick = {
                    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                    clipboard.setPrimaryClip(ClipData.newPlainText(currentCard.title, currentCard.payload))
                    Toast.makeText(
                        context,
                        if (currentCard.isUrl) "Ссылка скопирована" else "vCard скопирован",
                        Toast.LENGTH_SHORT,
                    ).show()
                },
                enabled = hasPayload,
                border = BorderStroke(1.dp, EditorialColors.BorderStrong),
                colors = ButtonDefaults.outlinedButtonColors(
                    containerColor = EditorialColors.Surface,
                    contentColor = EditorialColors.Ink,
                ),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp),
            ) {
                Icon(Icons.Outlined.ContentCopy, contentDescription = null, modifier = Modifier.size(17.dp))
                Spacer(Modifier.width(5.dp))
                Text("Копировать", fontSize = 13.5.sp, maxLines = 1)
            }

            if (currentCard.isUrl) {
                OutlinedButton(
                    onClick = {
                        runCatching {
                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(currentCard.payload)))
                        }.onFailure {
                            Toast.makeText(context, "Не удалось открыть ссылку", Toast.LENGTH_SHORT).show()
                        }
                    },
                    enabled = hasPayload,
                    border = BorderStroke(1.dp, EditorialColors.BorderStrong),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = EditorialColors.Surface,
                        contentColor = EditorialColors.Ink,
                    ),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(0.dp),
                    modifier = Modifier.size(48.dp),
                ) {
                    Icon(Icons.Outlined.OpenInBrowser, contentDescription = "Открыть сайт", modifier = Modifier.size(20.dp))
                }
            }
        }
    }
}

@Composable
private fun QrPlateCard(
    card: QrCardItem,
    onOpenSettings: () -> Unit,
) {
    val qrBitmap by produceState<Bitmap?>(initialValue = null, key1 = card.payload) {
        value = if (card.payload.isBlank()) {
            null
        } else {
            withContext(Dispatchers.Default) {
                runCatching { QrGenerator.renderBitmap(card.payload, sizePx = 768, marginModules = 2) }.getOrNull()
            }
        }
    }

    // Strictly pure white plate for reliable camera scanning even under system dark theme
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = Color.White,
        border = BorderStroke(1.5.dp, EditorialColors.Ink),
        shadowElevation = 2.dp,
        modifier = Modifier.fillMaxSize(),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 20.dp, vertical = 18.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = card.title,
                    fontWeight = FontWeight.Bold,
                    fontSize = 20.sp,
                    color = EditorialColors.Ink,
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                if (card.subtitle.isNotBlank()) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = card.subtitle,
                        fontSize = 13.5.sp,
                        color = EditorialColors.InkMuted,
                        textAlign = TextAlign.Center,
                        maxLines = 2,
                    )
                }
            }

            val bmp = qrBitmap
            if (bmp != null) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(0.9f)
                        .aspectRatio(1f)
                        .background(Color.White)
                        .padding(12.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Image(
                        bitmap = bmp.asImageBitmap(),
                        contentDescription = "QR-код: ${card.title}",
                        filterQuality = FilterQuality.None,
                        modifier = Modifier.fillMaxSize(),
                    )
                }
            } else if (card.payload.isNotBlank()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(0.9f)
                        .aspectRatio(1f)
                        .background(EditorialColors.PaperBg),
                )
            } else {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f)
                        .padding(16.dp),
                ) {
                    Text(
                        text = "Домен сайта ещё не указан",
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 16.sp,
                        color = EditorialColors.Ink,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "Откройте настройки и впишите адрес GitHub Pages или свой домен — QR появится сразу, пересобирать APK не нужно.",
                        fontSize = 13.5.sp,
                        color = EditorialColors.InkMuted,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(Modifier.height(14.dp))
                    Button(
                        onClick = onOpenSettings,
                        colors = ButtonDefaults.buttonColors(containerColor = EditorialColors.Accent),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Указать адрес сайта")
                    }
                }
            }

            Surface(
                shape = RoundedCornerShape(8.dp),
                color = EditorialColors.PaperBg,
                border = BorderStroke(1.dp, EditorialColors.Border),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    text = card.displayLine,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.5.sp,
                    color = EditorialColors.InkMuted,
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                )
            }
        }
    }
}
