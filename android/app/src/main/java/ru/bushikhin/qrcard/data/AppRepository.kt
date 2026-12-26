package ru.bushikhin.qrcard.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.core.handlers.ReplaceFileCorruptionHandler
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import ru.bushikhin.qrcard.domain.UrlComposer
import ru.bushikhin.qrcard.domain.VCardBuilder
import ru.bushikhin.qrcard.domain.VCardFields
import java.io.IOException

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(
    name = "qr_card_settings",
    corruptionHandler = ReplaceFileCorruptionHandler { emptyPreferences() },
)

@Serializable
data class SharedContacts(
    val telegram: String = "",
    val max: String = "",
    val email: String = "",
    val profi: String = "",
    val github: String = "",
)

@Serializable
data class SharedProfile(
    val name: String = "Андрей Бушихин",
    val lastName: String = "Бушихин",
    val firstName: String = "Андрей",
    val shortName: String = "Андрей",
    val monogram: String = "АБ",
    val city: String = "Ярославль",
    val country: String = "Россия",
    val timezone: String = "МСК",
    val hourlyRate: String = "2 000 ₽/час",
    val role: String = "Делаю сайты, ботов, приложения и ИИ-инструменты для бизнеса",
    val defaultBaseUrl: String = "",
    val utmEnabled: Boolean = true,
    val utmParam: String = "from=qr",
    val contacts: SharedContacts = SharedContacts(),
)

@Serializable
data class SharedFlagshipCase(
    val slug: String,
    val title: String,
    val qrTitle: String = "",
    val qrSubtitle: String = "",
    val showInQr: Boolean = true,
)

@Serializable
data class SharedCases(
    val flagships: List<SharedFlagshipCase> = emptyList(),
)

@Serializable
data class CustomQrCard(
    val id: String,
    val chip: String,
    val title: String,
    val url: String,
)

data class AppSettings(
    val baseUrl: String,
    val utmEnabled: Boolean,
    val autoBrightness: Boolean,
    val hiddenIds: Set<String>,
    val customCards: List<CustomQrCard>,
    val vcard: VCardFields,
)

sealed interface QrCardItem {
    val id: String
    val chip: String
    val title: String
    val subtitle: String
    val payload: String
    val displayLine: String
    val isUrl: Boolean
    val canHide: Boolean

    data class WebCard(
        override val id: String,
        override val chip: String,
        override val title: String,
        override val subtitle: String,
        override val payload: String,
        override val displayLine: String,
        override val canHide: Boolean = true,
    ) : QrCardItem {
        override val isUrl: Boolean = true
    }

    data class VCard(
        override val id: String = "vcard",
        override val chip: String = "Контакт",
        override val title: String = "Офлайн-контакт (vCard)",
        override val subtitle: String = "Сохраняется в телефон без интернета",
        override val payload: String,
        override val displayLine: String = "vCard 3.0 · UTF-8 (офлайн)",
        override val canHide: Boolean = true,
    ) : QrCardItem {
        override val isUrl: Boolean = false
    }
}

class AppRepository(private val context: Context) {
    private val json = Json { ignoreUnknownKeys = true }

    val defaultProfile: SharedProfile by lazy {
        runCatching {
            val text = context.assets.open("shared/profile.json").bufferedReader().use { it.readText() }
            json.decodeFromString<SharedProfile>(text)
        }.getOrDefault(SharedProfile())
    }

    val defaultCases: SharedCases by lazy {
        runCatching {
            val text = context.assets.open("shared/cases.json").bufferedReader().use { it.readText() }
            json.decodeFromString<SharedCases>(text)
        }.getOrDefault(SharedCases())
    }

    private object Keys {
        val baseUrl = stringPreferencesKey("base_url")
        val utmEnabled = booleanPreferencesKey("utm_enabled")
        val autoBrightness = booleanPreferencesKey("auto_brightness")
        val hiddenIds = stringSetPreferencesKey("hidden_ids")
        val customCards = stringPreferencesKey("custom_cards")
        val vcFullName = stringPreferencesKey("vc_full_name")
        val vcLastName = stringPreferencesKey("vc_last_name")
        val vcFirstName = stringPreferencesKey("vc_first_name")
        val vcRole = stringPreferencesKey("vc_role")
        val vcCity = stringPreferencesKey("vc_city")
        val vcCountry = stringPreferencesKey("vc_country")
        val vcPhone = stringPreferencesKey("vc_phone")
        val vcEmail = stringPreferencesKey("vc_email")
        val vcTelegram = stringPreferencesKey("vc_telegram")
        val vcMax = stringPreferencesKey("vc_max")
        val vcProfi = stringPreferencesKey("vc_profi")
        val vcGithub = stringPreferencesKey("vc_github")
    }

    val settingsFlow: Flow<AppSettings> = context.dataStore.data
        .catch { err ->
            if (err is IOException) emit(emptyPreferences()) else throw err
        }
        .map { prefs ->
        val p = defaultProfile
        val customJson = prefs[Keys.customCards].orEmpty()
        val customs = if (customJson.isNotBlank()) {
            runCatching { json.decodeFromString<List<CustomQrCard>>(customJson) }.getOrDefault(emptyList())
        } else {
            emptyList()
        }
        val baseUrl = prefs[Keys.baseUrl] ?: p.defaultBaseUrl
        AppSettings(
            baseUrl = baseUrl,
            utmEnabled = prefs[Keys.utmEnabled] ?: p.utmEnabled,
            autoBrightness = prefs[Keys.autoBrightness] ?: true,
            hiddenIds = prefs[Keys.hiddenIds] ?: emptySet(),
            customCards = customs,
            vcard = VCardFields(
                lastName = prefs[Keys.vcLastName] ?: p.lastName,
                firstName = prefs[Keys.vcFirstName] ?: p.firstName,
                fullName = prefs[Keys.vcFullName] ?: p.name,
                role = prefs[Keys.vcRole] ?: p.role,
                city = prefs[Keys.vcCity] ?: p.city,
                country = prefs[Keys.vcCountry] ?: p.country,
                phone = prefs[Keys.vcPhone] ?: "",
                email = prefs[Keys.vcEmail] ?: p.contacts.email,
                url = baseUrl,
                telegram = prefs[Keys.vcTelegram] ?: p.contacts.telegram,
                max = prefs[Keys.vcMax] ?: p.contacts.max,
                profi = prefs[Keys.vcProfi] ?: p.contacts.profi,
                github = prefs[Keys.vcGithub] ?: p.contacts.github,
            ),
        )
    }

    fun buildAllCards(settings: AppSettings): List<QrCardItem> {
        val list = mutableListOf<QrCardItem>()
        val mainUrl = UrlComposer.composeCardUrl(
            baseUrl = settings.baseUrl,
            caseSlug = null,
            utmEnabled = settings.utmEnabled,
            utmParam = defaultProfile.utmParam,
        )
        list += QrCardItem.WebCard(
            id = "home",
            chip = "Визитка",
            title = "${defaultProfile.name} — визитка",
            subtitle = "Все проекты и чем занимаюсь",
            payload = mainUrl,
            displayLine = mainUrl.ifEmpty { "Укажите URL сайта в настройках" },
            canHide = false,
        )

        for (item in defaultCases.flagships.filter { it.showInQr }) {
            val url = UrlComposer.composeCardUrl(
                baseUrl = settings.baseUrl,
                caseSlug = item.slug,
                utmEnabled = settings.utmEnabled,
                utmParam = defaultProfile.utmParam,
            )
            list += QrCardItem.WebCard(
                id = item.slug,
                chip = item.qrTitle.ifBlank { item.title }
                    .split(Regex("[\\s·/]+"))
                    .firstOrNull()
                    .orEmpty()
                    .ifBlank { item.title },
                title = item.qrTitle.ifBlank { item.title },
                subtitle = item.qrSubtitle,
                payload = url,
                displayLine = url.ifEmpty { "Укажите URL сайта в настройках" },
            )
        }

        for (custom in settings.customCards) {
            val normalized = UrlComposer.normalizeBaseUrl(custom.url)
            if (normalized.isNotEmpty()) {
                list += QrCardItem.WebCard(
                    id = "custom:${custom.id}",
                    chip = custom.chip.ifBlank { custom.title.take(12) },
                    title = custom.title,
                    subtitle = "Своя QR-карточка",
                    payload = normalized,
                    displayLine = normalized,
                )
            }
        }

        val vcardText = VCardBuilder.build(settings.vcard.copy(url = settings.baseUrl))
        list += QrCardItem.VCard(payload = vcardText)
        return list
    }

    suspend fun saveSettings(settings: AppSettings) {
        context.dataStore.edit { prefs ->
            prefs[Keys.baseUrl] = settings.baseUrl.trim()
            prefs[Keys.utmEnabled] = settings.utmEnabled
            prefs[Keys.autoBrightness] = settings.autoBrightness
            prefs[Keys.hiddenIds] = settings.hiddenIds
            prefs[Keys.customCards] = json.encodeToString(settings.customCards)
            prefs[Keys.vcFullName] = settings.vcard.fullName.trim()
            prefs[Keys.vcLastName] = settings.vcard.lastName.trim()
            prefs[Keys.vcFirstName] = settings.vcard.firstName.trim()
            prefs[Keys.vcRole] = settings.vcard.role.trim()
            prefs[Keys.vcCity] = settings.vcard.city.trim()
            prefs[Keys.vcCountry] = settings.vcard.country.trim()
            prefs[Keys.vcPhone] = settings.vcard.phone.trim()
            prefs[Keys.vcEmail] = settings.vcard.email.trim()
            prefs[Keys.vcTelegram] = settings.vcard.telegram.trim()
            prefs[Keys.vcMax] = settings.vcard.max.trim()
            prefs[Keys.vcProfi] = settings.vcard.profi.trim()
            prefs[Keys.vcGithub] = settings.vcard.github.trim()
        }
    }

    suspend fun setAutoBrightness(enabled: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[Keys.autoBrightness] = enabled
        }
    }

    suspend fun resetDefaults() {
        context.dataStore.edit { it.clear() }
    }
}
