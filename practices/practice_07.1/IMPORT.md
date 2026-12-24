# Практика 7.1: что вставить и что сдать

Готовый сценарий: `workflow.json`.
Тестовый код для PR: `sample-pr/`.

На GitHub нужно залить **тестовый репозиторий и PR**. JSON сценария на GitHub класть не обязательно: его сдают экспортом из n8n.

Скриншоты Executions и Data Table появляются только после реальных запусков. Их нужно снять у себя.

## 1. Data Table в n8n

Создайте таблицу `reviewed_prs` со столбцами типа string:

- `pr_id`
- `pr_number`
- `repo`
- `command`
- `model`

## 2. Импорт сценария

1. Новый workflow → меню → Import from File / paste JSON → `workflow.json`.
2. В нодах `PR Trigger` и `Comment Trigger` поставьте свой GitHub credential, свой логин и тестовый репозиторий вместо `YOUR_GITHUB_LOGIN` / `YOUR_TEST_REPO`.
3. В `Get PR`, `Get PR Diff`, `Post Inline Review` выберите тот же GitHub credential.
4. В `Primary Chat Model` и `Secondary Chat Model` выберите credential нейросети и **две разные модели**.
5. В нодах Data Table выберите таблицу `reviewed_prs`, если имя не подхватилось.
6. Сохраните и активируйте workflow.

## 3. Тестовый PR на GitHub

Нужен репозиторий, где у вашего токена есть admin (иначе n8n не создаст webhook).

1. Создайте репозиторий, в `main` положите `sample-pr/main/app.py`.
2. Ветка `review-demo`: замените `app.py` на `sample-pr/branch/app.py` и добавьте `sample-pr/branch/utils.py`.
3. Откройте PR в `main`. После активации workflow ревью должно прийти само.
4. В том же PR напишите комментарий `/make_other_ai_review`.
5. Затем комментарий `/make_ai_review` — повторное ревью основной моделью запускаться не должно.

Чтобы отдельно показать `/make_ai_review` как запуск ревью: откройте второй PR, пока workflow выключен, включите workflow и напишите `/make_ai_review`.

## 4. Что сдать

- Экспорт сценария из n8n после настройки credentials.
- Ссылку на тестовый PR, где видны комментарии ассистента, в том числе точечные к блокам diff.
- Скриншоты вкладки Executions:
  - открытие PR
  - `/make_other_ai_review`
  - первый `/make_ai_review`, если показываете его отдельно
  - повторный `/make_ai_review` — сценарий доходит до проверки таблицы и останавливается
- Скриншот содержимого `reviewed_prs` с id PR.

## 5. Что показать ревьюверу

- `/make_other_ai_review` идёт во вторую модель, `/make_ai_review` и открытие PR — в первую.
- Состояние хранится в Data Table `reviewed_prs`, ключ — `pr_id`.
- Повторный `/make_ai_review` проверяет таблицу нодой `PR not reviewed yet?` и не идёт в модель.
- Diff режется на hunks (`@@ ... @@`), комментарий ставится на строку каждого блока.
