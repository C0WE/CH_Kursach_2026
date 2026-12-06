# Эксплуатация локального MVP

## Проверка готовности

`docker compose ps` показывает состояние контейнеров. Backend становится здоровым после запуска приложения, который включает подключение к собственной БД. Endpoint `/health` проверяет процесс, а не непрерывную доступность БД после старта. Полноценного `/ready` с повторной проверкой БД пока нет.

Логи сервисов — JSON с requestId и длительностью обработки, без тела запроса, пароля, Authorization и сервисного ключа. Nginx может вернуть свой 502/504 при остановке upstream; интерфейс обрабатывает это как недоступность функции. Donation возвращает собственный JSON 503 при сбое Campaign.

## Резервная копия

Сделайте отдельный SQL dump каждой БД. Для согласованного учебного снимка на время копирования остановите серверные сервисы, оставив PostgreSQL работающим:

```sh
docker compose stop auth-service campaign-service donation-service
docker compose exec -T postgres pg_dump -U postgres -d auth_db -f /tmp/auth_db.sql
docker compose exec -T postgres pg_dump -U postgres -d campaign_db -f /tmp/campaign_db.sql
docker compose exec -T postgres pg_dump -U postgres -d donation_db -f /tmp/donation_db.sql
docker compose cp postgres:/tmp/auth_db.sql ./auth_db.sql
docker compose cp postgres:/tmp/campaign_db.sql ./campaign_db.sql
docker compose cp postgres:/tmp/donation_db.sql ./donation_db.sql
docker compose start auth-service campaign-service donation-service
```

Копируйте SQL-файлы в защищённое место вне репозитория: они содержат данные пользователей и хеши паролей. Сохраните также `.env` и `secrets/` отдельно. Без них восстановленный стенд может потерять доступ к БД и ключам JWT.

## Восстановление в отдельный стенд

Создайте новый стенд с пустыми БД и теми же владельцами. До запуска Backend скопируйте dump в PostgreSQL и выполните:

```sh
docker compose cp ./auth_db.sql postgres:/tmp/auth_db.sql
docker compose exec -T postgres psql -U postgres -d auth_db -v ON_ERROR_STOP=1 -f /tmp/auth_db.sql
```

Повторите для campaign_db и donation_db. SQL dump включает историю `_prisma_migrations`; затем можно запустить сервисы. Эти команды рассчитаны на пустые БД: для существующих таблиц нужен отдельно спланированный процесс восстановления. Процедура резервного копирования описана, но эксперимент восстановления из dump в этом окружении не выполнялся.

## Секреты и внешнее размещение

Не коммитьте `.env`, закрытый ключ и SQL dump. Пример `.env.example` содержит только заглушки. Значения паролей в URL подключения должны быть URL-safe; генератор использует hex.

Учебный стенд слушает только 127.0.0.1. Перед внешним размещением требуются HTTPS, управление секретами, регламент обновления зависимостей и резервирования. Demo-подтверждение должно быть отключено вне демонстрационного окружения. Текущий адаптер не взаимодействует с банками.
