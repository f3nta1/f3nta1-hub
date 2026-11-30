const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
const url = URL.parse(process.env.MINI_APP_URL ?? '')

if (!token || !/^\d+:[\w-]+$/.test(token) || url?.protocol !== 'https:' || url.username || url.password) {
  console.error('Укажите TELEGRAM_BOT_TOKEN и публичный HTTPS-адрес MINI_APP_URL в локальном .env.')
  process.exit(1)
}

try {
  const response = await fetch(`https://api.telegram.org/bot${token}/setChatMenuButton`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ menu_button: { type: 'web_app', text: 'F3NTA1 HUB', web_app: { url: url.href } } }),
    signal: AbortSignal.timeout(10_000),
    redirect: 'error',
  })
  const result = await response.json()
  if (!response.ok || result.ok !== true) {
    console.error(`Telegram отклонил изменение кнопки меню (HTTP ${response.status}).`)
    process.exitCode = 1
  } else {
    console.log('Кнопка F3NTA1 HUB установлена в меню бота.')
  }
} catch {
  console.error('Не удалось получить ответ от Telegram Bot API.')
  process.exitCode = 1
}
