# Как включить вход, облако и настоящий ИИ в Fitora

Код уже готов. Чтобы функции включились, нужно создать три бесплатных аккаунта и вписать ключи в `config.js`.
Делай по порядку: облако работает только вместе со входом через Google.

| Шаг | Что даёт | Сколько стоит | Время |
|---|---|---|---|
| 1. Google Client ID | Вход через Google | Бесплатно | ~10 мин |
| 2. Supabase | Данные в облаке, на всех устройствах | Бесплатно (до 50 000 пользователей) | ~10 мин |
| 3. Gemini + Cloudflare | Настоящий ИИ-тренер и распознавание еды по фото | Бесплатно (дневные лимиты) | ~15 мин |
| 4. WhatsApp для жалоб | Сообщения «цена неверная» приходят тебе | Бесплатно | 1 мин |

---

## 1. Google Client ID (вход через Google)

1. Открой https://console.cloud.google.com, войди своим Google-аккаунтом.
2. Сверху: **Select a project → New project**, имя `Fitora` → **Create**.
3. Меню слева: **APIs & Services → OAuth consent screen** (или **Google Auth Platform → Branding**).
   - App name: `Fitora`, User support email: твоя почта.
   - Audience: **External**.
   - Contact email: твоя почта → **Create**.
4. **Clients → Create client**:
   - Application type: **Web application**, имя `Fitora web`.
   - **Authorized JavaScript origins**, добавь две строки:
     - `https://yessengaliyev.github.io`
     - `http://localhost:5180`
   - **Create**.
5. Скопируй **Client ID** (вида `1234-abc.apps.googleusercontent.com`). Если покажут **Client secret**, тоже сохрани: он нужен в шаге 2.
6. **Audience → Publish app**, чтобы входить мог любой, а не только тестовые пользователи.

**Пришли мне Client ID.** Он не секретный, его можно писать в чат.

## 2. Supabase (облачное хранение)

1. Открой https://supabase.com → **Start your project**, войди через GitHub.
2. **New project**: имя `fitora`, придумай пароль базы (сохрани его у себя, мне он не нужен), регион **Central EU (Frankfurt)** → **Create**.
3. Подожди 1–2 минуты, пока проект создастся.
4. Слева **SQL Editor → New query**. Вставь всё содержимое файла `server/supabase.sql` → **Run**. Должно быть «Success».
5. Слева **Authentication → Sign In / Providers → Google**:
   - Включи **Enable**.
   - **Client IDs**: вставь Client ID из шага 1.
   - **Client Secret**: вставь secret из шага 1.
   - Галочку **Skip nonce check** не ставь.
   - **Save**.
6. **Project Settings → API** (или **Data API**). Скопируй:
   - **Project URL** (вида `https://abcd.supabase.co`);
   - ключ **anon public** (длинная строка, начинается с `eyJ` или `sb_publishable_`).

**Пришли мне Project URL и anon public key.** Это публичный ключ: доступ к данным закрыт правилами из SQL, каждый видит только свои данные.
Ключ **service_role** или **secret** никому не присылай и никуда не вставляй.

## 3. Настоящий ИИ (бесплатно: Gemini + Cloudflare)

Сервер `server/worker.js` сам выбирает нейросеть: Claude (если есть платный ключ) → Gemini (бесплатный ключ) → Cloudflare Workers AI (бесплатно, без ключа).
Если одна не ответила (кончился дневной лимит), пробуется следующая.

### 3.1 Бесплатный ключ Gemini
1. Открой https://aistudio.google.com и войди Google-аккаунтом.
2. Слева **Get API key** → **Create API key** → выбери проект **Fitora** (или «Create in new project»).
3. Скопируй ключ (начинается на `AIza...`). **Мне не присылай** — он вставляется только в Cloudflare.

### 3.2 Сервер на Cloudflare
1. https://dash.cloudflare.com → зарегистрируйся (бесплатно, карта не нужна).
2. **Workers & Pages → Create → Create Worker** (шаблон «Hello World»), имя `fitora-ai` → **Deploy**.
3. **Edit code**: удали всё и вставь содержимое `server/worker.js` → **Deploy**.
4. Вернись к воркеру → **Settings**:
   - **Variables and Secrets → Add**: Type **Secret**, Name `GEMINI_API_KEY`, Value — ключ `AIza...` → **Deploy**.
   - **Bindings → Add → Workers AI**, Variable name `AI` → **Deploy** (запасная бесплатная нейросеть).
5. Скопируй адрес воркера (`https://fitora-ai.<имя>.workers.dev`) и **пришли мне**.

Проверка: открой адрес воркера в браузере — должно быть `{"ok":true,"providers":["gemini","cloudflare"]}`.

### Если позже захочешь платный Claude (лучшее качество)
На https://platform.claude.com: пополни баланс, поставь месячный лимит, создай API key (`sk-ant-...`)
и добавь его в воркер как Secret `ANTHROPIC_API_KEY`. Сервер сам начнёт отвечать через Claude.
Примерно 5–10 ₸ за ответ (дешевле — переменная `CLAUDE_MODEL` = `claude-haiku-5-5`).

## 4. WhatsApp для жалоб на данные

Под каждым залом есть ссылка «Цена, график или телефон неверные? Сообщить».
Сейчас она открывает форму на GitHub, а у обычных людей там обычно нет аккаунта.

**Пришли номер WhatsApp** (например, `77011234567`), куда должны приходить такие сообщения. Номер будет виден в коде сайта.

## 5. Свой домен (по желанию)

Например, `fitora.kz` стоит 5–10 тыс. ₸ в год (ps.kz, hoster.kz).
Купи домен и напиши мне. Я подскажу, какие DNS-записи добавить, и подключу домен к GitHub Pages.
После этого в Google Client ID (шаг 1.4) нужно будет добавить новый адрес.

---

## Что уже работает без всех этих шагов

- **Резервная копия:** Профиль → «Мои данные» → «Скачать копию» / «Загрузить копию». Можно перенести данные на другой телефон файлом.
- **Казахский язык:** кнопка **ҚАЗ** в шапке. Переведён интерфейс. Упражнения, продукты и ответы тренера пока на русском.
- **Сообщить об ошибке** под каждым залом (пока через GitHub).
