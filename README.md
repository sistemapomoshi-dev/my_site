# Сайт-визитка и Android QR-компаньон (Андрей Бушихин)

Две части в одном репозитории с единым источником данных (`shared/profile.json` и `shared/cases.json`):
- `web/` — статический сайт-визитка на Vite + TypeScript со встроенными презентациями кейсов, живыми прототипами **АПОЗ** и **Химчистки**, скачиванием `.vcf` и запасным экраном `/qr/`.
- `android/` — нативное офлайн-приложение для Android (`Kotlin + Jetpack Compose + ZXing`), которое показывает контрастные QR-коды с автояркостью, плиткой в шторке (Quick Settings Tile) и виджетом рабочего стола.

## 1. Как заполнить реальные контакты и адрес сайта
1. Откройте `shared/profile.json` и заполните нужные поля:
   - `defaultBaseUrl`: адрес на GitHub Pages (например, `https://<ваш-логин>.github.io/<репозиторий>`) или свой домен.
   - `contacts`: `telegram`, `max`, `email`, `profi`, `github`. Пустые поля автоматически скрываются на сайте.
2. Запустите синхронизацию и проверку:
   ```powershell
   node scripts/sync-shared.mjs
   ```
   (Скрипт обновит `web/src/data/` и `android/app/src/main/assets/shared/`.)

## 2. Локальная сборка и проверка сайта (`web/`)
На Windows используйте `npm.cmd`:
```powershell
node scripts/prepare-media.mjs       # перекодировка скриншотов в WebP и видео в MP4
node scripts/prepare-prototypes.mjs  # безопасные копии прототипов с demo-guard.js
node scripts/sync-shared.mjs         # валидация и синхронизация shared/
Push-Location web
npm.cmd install
npm.cmd run test
npm.cmd run build
Pop-Location
```

## 3. Публикация на GitHub Pages
1. Создайте репозиторий на GitHub и загрузите проект в ветку `main`.
   *(Папка `web/public/media/` и `web/public/prototypes/` уже подготовлены — они не требуют исходных папок с других дисков при сборке в GitHub Actions.)*
2. В настройках репозитория: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Workflow `.github/workflows/deploy-pages.yml` автоматически прогонит `sync-shared.mjs`, тесты, соберёт `web/dist/` и опубликует сайт (включая `/qr/`).

## 4. Сборка Android-приложения (`.apk`)
```powershell
$env:JAVA_HOME='C:\DevTools\JDK21'
Push-Location android
.\gradlew.bat testDebugUnitTest assembleDebug
Pop-Location
```
Готовый установочный файл появится в:
`android/app/build/outputs/apk/debug/app-debug.apk`

## 5. Как установить APK на смартфон и обновить домен без пересборки
1. Перекиньте `app-debug.apk` на телефон (Telegram «Избранное», кабель или облако) — либо через ADB:
   ```powershell
   C:\DevTools\AndroidSdk\platform-tools\adb.exe install -r android\app\build\outputs\apk\debug\app-debug.apk
   ```
2. При установке Android попросит разрешить установку из этого источника (один раз).
3. Откройте **«Моя визитка» → иконка шестерёнки (Настройки)**:
   - впишите `Базовый URL` (сначала GitHub Pages, позже любой свой домен) и нажмите **«Сохранить»** — все QR-коды обновятся мгновенно, без пересборки APK;
   - при желании добавьте телефон в блок **«Офлайн-контакт (vCard 3.0)»** — он сохранится только локально на вашем телефоне и не попадёт на сайт;
   - включите/выключите метку `?from=qr`, автояркость и видимость отдельных карточек.
4. Для запуска в 1 секунду:
   - откройте шторку быстрых настроек Android → «Карандаш» → перетащите плитку **«Моя визитка»**;
   - либо добавьте виджет рабочего стола **«QR-визитка»**.
