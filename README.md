# F3NTA1 HUB

Персональный Telegram Mini App с ником `f3nta1` и вращающейся скульптурой из процедурных линий.

## Локальный запуск

Node.js 24 LTS.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Перетаскивание поворачивает скульптуру, а нажатие запускает волну. Интерфейс учитывает настройку уменьшенного движения и приостанавливает анимацию поля, когда приложение скрыто.

## GitHub Pages

1. Опубликуй исходники в публичном репозитории GitHub с веткой `main`.
2. В репозитории открой **Settings → Pages → Build and deployment → Source → GitHub Actions**.
3. Запусти **Deploy F3NTA1 HUB** во вкладке **Actions**. Последующие отправки в `main` запустят публикацию автоматически.
4. Возьми HTTPS-адрес из результата задачи `deploy`. Относительные пути Vite поддерживают публикацию в подпапке репозитория.

## Кнопка в Telegram

Создай локальный `.env` из `.env.example`. Укажи токен бота и опубликованный HTTPS-адрес GitHub Pages. Затем запусти:

```sh
npm run telegram:menu
```

Команда меняет кнопку меню бота на **F3NTA1 HUB**. Для запуска из профиля бота дополнительно настрой **Main Mini App** в @BotFather, указав тот же URL. Сам интерфейс статический, токен для сборки и публикации не требуется.

- [Telegram Mini Apps](https://core.telegram.org/bots/webapps)
- [Публикация через GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
