# AGENTS.md — Точка входа в проект `my_site`

> Веб-исключение ICM: контекст разделён на 3 компактных файла в корне — [AGENTS.md](AGENTS.md), [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md).

## Назначение
Персональный сайт-визитка Андрея Бушихина (`web/`) со встроенными интерактивными презентациями кейсов и живыми прототипами + офлайн-приложение-компаньон для Android (`android/`), показывающее QR-коды на встречах.

## Единый источник правды (SSOT)
- `shared/profile.json` — имя, локация, ставка, контакты, `defaultBaseUrl`, `utmEnabled`.
- `shared/cases.json` — 6 флагманских презентаций (`ekvilos`, `shpargalki`, `sks`, `apoz`, `himchistka`, `sonex`) и 7 компактных проектов (`moreProjects`).
- Синхронизация в `web/src/data/` и `android/app/src/main/assets/shared/`:
  ```powershell
  node scripts/sync-shared.mjs
  ```

## Сборка и проверки (Windows PowerShell 5.1)
- Всегда использовать `npm.cmd` (не `npm`).
- Веб (`web/`):
  ```powershell
  node scripts/prepare-media.mjs
  node scripts/prepare-prototypes.mjs
  node scripts/sync-shared.mjs
  npm.cmd --prefix web run test
  npm.cmd --prefix web run build
  ```
- Android (`android/`):
  ```powershell
  $env:JAVA_HOME='C:\DevTools\JDK21'
  Push-Location android; .\gradlew.bat testDebugUnitTest assembleDebug; Pop-Location
  ```
- `android/local.properties` хранит `sdk.dir=C\:/DevTools/AndroidSdk` и исключён из Git.

## Жёсткие правила
1. **Соседние проекты — строго read-only.** Не изменять файлы за пределами `C:\Projects\Codex\my_site`.
2. **Только реальные факты.** Не выдумывать цифры, отзывы, клиентов, ссылки и заглушки `@username` / `example.com`. Пустые контакты в `shared/profile.json` аккуратно скрываются в UI.
3. **Анти-нейрослоп.** Соблюдать стоп-лист фраз из [PRODUCT.md](PRODUCT.md) и визуальную систему из [DESIGN.md](DESIGN.md).
4. **Без секретов и ПДн.** Не коммитить ключи, подписи, `.env`, дампы и персональные данные.
5. **Исключённые кейсы.** Не добавлять Text Emotion Analyzer, Семейный бюджет (Finance) и Локальную базу знаний (SVP).
