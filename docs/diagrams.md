# Диаграммы CharityHub

## Компоненты и развёртывание

```mermaid
flowchart TB
    Browser[Браузер] --> Nginx[Nginx localhost:8081]
    subgraph Compose[Docker Compose — 6 контейнеров]
        Nginx --> Frontend[HTML/CSS/JavaScript / Nginx]
        Nginx --> Auth[Auth Service / NestJS]
        Nginx --> Campaign[Campaign Service / NestJS]
        Nginx --> Donation[Donation Service / NestJS]
        Donation -->|HTTP + X-Service-Token, timeout 2s| Campaign
        Donation --> Adapter[DemoPaymentAdapter внутри Donation]
        subgraph PG[Один контейнер PostgreSQL]
            ADB[(auth_db)]
            CDB[(campaign_db)]
            DDB[(donation_db)]
        end
        Auth -->|auth_user| ADB
        Campaign -->|campaign_user| CDB
        Donation -->|donation_user| DDB
    end
    Private[Закрытый RSA ключ] --> Auth
    Public[Публичный RSA ключ] --> Auth
    Public --> Campaign
    Public --> Donation
```

## Пожертвование

```mermaid
sequenceDiagram
    actor U as Пользователь
    participant F as HTML/CSS/JavaScript
    participant D as Donation Service
    participant C as Campaign Service
    participant DB as donation_db
    U->>F: Указать сумму
    F->>D: POST /api/donations + JWT
    D->>D: Проверка подписи и DTO
    D->>C: GET /internal/campaigns/id/eligibility + ключ
    alt Campaign недоступен
        C--xD: Сбой / timeout
        D-->>F: 503, записи нет
    else Кампания не активна
        C-->>D: acceptsDonations=false
        D-->>F: 409, записи нет
    else Допущена
        C-->>D: active, RUB
        D->>DB: Создать donation pending и payment_attempt created
        D-->>F: 201, ID
        U->>F: Подтвердить тестовую оплату
        F->>D: POST /api/donations/id/confirm-demo + JWT
        D->>DB: BEGIN, проверить владельца
        D->>DB: UPDATE donation WHERE status=pending
        D->>DB: UPDATE payment_attempt, COMMIT
        D-->>F: 200, success
        F->>D: GET /api/donations/campaign/id/total
        D->>DB: SUM(amount_minor) WHERE status=success
        D-->>F: Сумма и количество
    end
```

## Данные

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
        varchar name
        varchar email UK
        text password_hash
        enum role
        timestamp created_at
    }
    CAMPAIGN_CAMPAIGNS {
        uuid id PK
        uuid creator_id "Логический ID из Auth, без FK"
        varchar title
        text description
        bigint goal_amount_minor
        char currency
        enum status
        timestamp created_at
        timestamp updated_at
    }
    DONATION_DONATIONS {
        uuid id PK
        uuid user_id "Логический ID из Auth, без FK"
        uuid campaign_id "Логический ID из Campaign, без FK"
        bigint amount_minor
        char currency
        enum status
        timestamp created_at
        timestamp paid_at
    }
    DONATION_PAYMENT_ATTEMPTS {
        uuid id PK
        uuid donation_id FK
        varchar external_reference UK
        enum status
        timestamp created_at
    }
    DONATION_DONATIONS ||--o{ DONATION_PAYMENT_ATTEMPTS : attempts
```

Три префикса обозначают три отдельные БД. Единственный физический внешний ключ находится внутри donation_db. Межбазовые ID не дают сервису права читать чужую БД.

## Состояния кампании

```mermaid
stateDiagram-v2
    [*] --> pending: пользователь создаёт
    pending --> active: администратор одобряет
    pending --> rejected: администратор отклоняет
    active --> completed: автор или администратор
    rejected --> [*]
    completed --> [*]
```
