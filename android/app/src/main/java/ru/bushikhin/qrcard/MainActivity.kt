package ru.bushikhin.qrcard

import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import kotlinx.coroutines.launch
import ru.bushikhin.qrcard.data.AppRepository
import ru.bushikhin.qrcard.ui.MainQrScreen
import ru.bushikhin.qrcard.ui.SettingsScreen
import ru.bushikhin.qrcard.ui.theme.EditorialColors
import ru.bushikhin.qrcard.ui.theme.QrCardTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val repository = AppRepository(applicationContext)

        setContent {
            QrCardTheme {
                val scope = rememberCoroutineScope()
                val loadedSettings by repository.settingsFlow.collectAsState(initial = null)
                var showSettings by remember { mutableStateOf(false) }

                BackHandler(enabled = showSettings) {
                    showSettings = false
                }

                val settings = loadedSettings
                if (settings == null) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(EditorialColors.PaperBg),
                    )
                    return@QrCardTheme
                }

                val allCards = remember(settings) { repository.buildAllCards(settings) }
                val visibleCards = remember(allCards, settings.hiddenIds) {
                    allCards.filterNot { it.canHide && it.id in settings.hiddenIds }
                }

                if (showSettings) {
                    val snapshot = remember(showSettings) { settings }
                    SettingsScreen(
                        initial = snapshot,
                        allCards = allCards,
                        onSave = { updated ->
                            scope.launch {
                                repository.saveSettings(updated)
                                Toast.makeText(this@MainActivity, "Сохранено", Toast.LENGTH_SHORT).show()
                                showSettings = false
                            }
                        },
                        onReset = {
                            scope.launch {
                                repository.resetDefaults()
                                Toast.makeText(this@MainActivity, "Настройки сброшены", Toast.LENGTH_SHORT).show()
                                showSettings = false
                            }
                        },
                        onBack = { showSettings = false },
                    )
                } else {
                    MainQrScreen(
                        monogram = repository.defaultProfile.monogram,
                        cards = visibleCards,
                        settings = settings,
                        onToggleBrightness = {
                            scope.launch {
                                repository.setAutoBrightness(!settings.autoBrightness)
                            }
                        },
                        onOpenSettings = { showSettings = true },
                    )
                }
            }
        }
    }
}
