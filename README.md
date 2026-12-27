# Tile Studio

Пользователь загружает фото комнаты, отмечает четыре угла стены, указывает размеры стены и плитки и загружает фото плитки. Приложение показывает на фото, как плитка ляжет на эту стену.

Открой эту папку как корень проекта. Нужны Node 24 и pnpm.

```bash
pnpm install
pnpm dev
```

Проверки: `pnpm typecheck`, `pnpm test`, `pnpm check:geometry`, `pnpm check:fsd`, `pnpm lint`, `pnpm build`.

Архитектура описана в `docs/architecture.md`. Задачи — в `docs/01.md` и `docs/02.md`. Для ревью можно передать diff и текст из `optional/reviewer.md`.
