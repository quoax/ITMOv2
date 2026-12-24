# Ответы и инструкция к практике 7.2

Этот файл нужен для сдачи и для устной проверки. Здесь: что сделано, где это лежит в n8n и в репозитории, как устроены три сценария, ответы на вопросы ревьювера, как подтвердить каждый критерий и как заново показать работу.

Инстанс n8n: [https://bannamodu8.app.n8n.cloud](https://bannamodu8.app.n8n.cloud)

Тестовый репозиторий: [https://github.com/quoax/ITMOv2](https://github.com/quoax/ITMOv2)

---

## 1. Что сделано по README

Практика 7.2 продолжает сценарий с занятия: классификация GitHub Issues через n8n. Домашняя работа идёт по шагам 1–9. Задачу на сверхрезультат (автофикс бага в master) не делали.

### Часть 1. Базовый Workflow 1

1. **Классификация.** При открытии Issue в `quoax/ITMOv2` срабатывает GitHub Trigger. Сценарий берёт только `action == opened`, вызывает классификатор, получает `type` (`bug` / `task` / `feature`) и `confidence`, Switch выбирает ветку, GitHub-нода ставит соответствующий лейбл.
2. **Эскалация.** Если `confidence < 0.8` или тип не из трёх допустимых, Issue получает лейбл `needs-triage`. Комментарий про тип не пишется.
3. **Sub-workflow.** Классификатор вынесен в отдельный сценарий. Основной сценарий вызывает его через Execute Workflow, передаёт `title` и `body`, получает `type` и `confidence`.

С занятия дополнительно остались:

- дедупликация через Data Table `processed_issues`: повторный webhook по тому же номеру Issue не обрабатывается второй раз;
- ветка first-time contributor: если `author_association == NONE`, ставится лейбл `first-time-contributor` и пишется приветствие со ссылкой на `CONTRIBUTING.md`.

### Часть 2. Еженедельная статистика → Gmail

4. Cron `0 9 * * 1` (понедельник 09:00, часовой пояс `Europe/Moscow`). В README записано `0 9 * * MON`; в n8n понедельник задаётся числом `1`. Это тот же день и то же время. Четыре HTTP-запроса к GitHub API забирают Issues с лейблами `bug`, `task`, `feature`, `needs-triage`.
5. Code node группирует Issues по типу и по автору и собирает HTML-таблицы.
6. Gmail node отправляет HTML-письмо на `bannamodu8@gmail.com`.

### Задание со звёздочкой

7. Статистика недели пишется в Data Table `weekly_issue_stats`.
8. Сценарий считает Δ к прошлой неделе по данным из этой таблицы и добавляет таблицу изменений в письмо.
9. Basic LLM Chain пишет аннотацию по текущей статистике и Δ. В письме она выводится блоком «AI-комментарий недели».

Для проверки недельный сценарий запускали вручную (Exec. ID **31**). Cron при этом настроен и сценарий опубликован.

### Что лежит в репозитории

Папка `practices/practice_07.2/`:

| Файл | Зачем |
|---|---|
| `My workflow 5.json` | экспорт основного Workflow 1 |
| `Issue Classifier Sub-workflow.json` | экспорт классификатора |
| `Weekly Issue Stats.json` | экспорт недельной статистики |
| `repo-link.txt` | ссылка на репозиторий и тестовые Issues |
| `executions.md` | скриншоты Executions по шагам |
| `gmail-weekly-report.png` | полученное письмо |
| `scr/` | скриншоты нод из запусков |
| `README.md` | условие практики |
| `answer.md` | этот файл |

Тестовые Issues:

- bug: [#9](https://github.com/quoax/ITMOv2/issues/9)
- task: [#10](https://github.com/quoax/ITMOv2/issues/10)
- feature: [#11](https://github.com/quoax/ITMOv2/issues/11)
- needs-triage: [#12](https://github.com/quoax/ITMOv2/issues/12) «Что-то не так»

---

## 2. Где что в n8n

Открыть список: левое меню **Overview** (или **Workflows**). На скрине проверки видны три сценария практики:

| Имя в n8n | ID | Роль | Статус |
|---|---|---|---|
| **My workflow 5** | `EVN8Ry0ctt9L5cVq` | Workflow 1: webhook, вызов классификатора, Switch, лейблы | опубликован |
| **Weekly Issue Stats** | `L1yVg46JgbK9Iv13` | недельная статистика, Data Table, Δ, AI, Gmail | опубликован |
| **Issue Classifier Sub-workflow** | `Y2GHL69Kyy6CwF5X` | классификатор: `title` + `body` → `type` + `confidence` | опубликован |

Прямые ссылки:

- [My workflow 5](https://bannamodu8.app.n8n.cloud/workflow/EVN8Ry0ctt9L5cVq)
- [Weekly Issue Stats](https://bannamodu8.app.n8n.cloud/workflow/L1yVg46JgbK9Iv13)
- [Issue Classifier Sub-workflow](https://bannamodu8.app.n8n.cloud/workflow/Y2GHL69Kyy6CwF5X)

Data Tables (левое меню **Data tables**):

| Таблица | ID | Что хранит |
|---|---|---|
| `processed_issues` | `9usALzW42EtCIKbt` | уже обработанные Issue: `issue_id`, `author`, `created_at` |
| `weekly_issue_stats` | `EptS736JlpP58Ujj` | статистика по неделям: `week_key`, `since`, `until`, `total`, `bug`, `task`, `feature`, `needs_triage`, `by_author`, `saved_at` |

Сейчас в `processed_issues` есть строки `9`, `10`, `11`, `12`. В `weekly_issue_stats` две недели:

- `2026-W51` — тестовая запись прошлой недели: total 3, bug 2, task 1, feature 0, needs_triage 0;
- `2026-W52` — реальный запуск: total 4, bug 1, task 1, feature 1, needs_triage 1.

Credentials (левое меню **Credentials**):

- **GitHub account** — OAuth для Trigger и GitHub-нод в My workflow 5;
- **Bearer Auth account** — токен для HTTP-запросов недельного сценария;
- **OpenAI account** — модель классификатора и AI-комментария;
- **Gmail account** — отправка письма.

Журнал запусков: левое меню **Executions**, либо внутри сценария вкладка **Executions**. Пары запусков классификации: основной сценарий + sub-workflow. Успешные ID из сдачи: **7/8** (bug), **12/13** (task), **17/18** (feature), **22/23** (needs-triage), **31** (недельный отчёт).

---

## 3. Сценарий My workflow 5

Это Workflow 1 из README. Он реагирует на событие GitHub `issues` в `quoax/ITMOv2`.

### Пайплайн

```text
Github Trigger
  → If (action == opened)
    → Get processed issue
      → Already processed?
          true  → стоп
          false → Call classifier
                    → Normalize classification
                      → Route by type
                          bug     → Label bug     → Comment bug
                          task    → Label task    → Comment task
                          feature → Label feature → Comment feature
                          unknown → Label needs-triage
                          fallback → Label needs-triage
                      → First-time contributor?
                          да  → Label first-time → Greet first-time → Save processed issue
                          нет → Save processed issue
```

Когда создаётся Issue, GitHub шлёт webhook. Сценарий отбрасывает всё, кроме `opened`. Если номер Issue уже есть в `processed_issues`, обработка останавливается. Иначе основной сценарий вызывает классификатор, нормализует ответ, Switch выбирает ветку, GitHub ставит лейбл. Для уверенных `bug` / `task` / `feature` пишется короткий комментарий. Для `needs-triage` комментарий про тип не пишется. В конце номер Issue сохраняется в Data Table.

### Ноды

**Github Trigger.** Слушает репозиторий `quoax/ITMOv2`, событие `issues`. На вход приходит webhook с `body.action`, `body.issue.title`, `body.issue.body`, `body.issue.number`, `body.issue.author_association`, `body.issue.user.login`.

**If.** Проверяет `{{ $json.body.action }} == opened`. Ветка true идёт дальше. Остальные действия (`labeled`, `closed` и т.д.) отбрасываются, поэтому проставление лейбла самим сценарием не запускает повторную классификацию.

**Get processed issue.** Data Table `processed_issues`, операция Get. Ищет строку с `issue_id`, равным номеру Issue. Включено Always Output Data, чтобы при отсутствии строки сценарий всё равно шёл дальше.

**Already processed?** Если `issue_id` не пустой, Issue уже обрабатывали — выход true, дальше ничего не делается. Если пустой — выход false, идём в классификатор.

**Call classifier.** Execute Workflow. Вызывает **Issue Classifier Sub-workflow** (`Y2GHL69Kyy6CwF5X`). Режим Run once with all items, Wait For Sub-Workflow Completion включён: основной сценарий ждёт ответа. На вход:

- `title` = `{{ $('Github Trigger').item.json.body.issue.title }}`
- `body` = `{{ $('Github Trigger').item.json.body.issue.body || '' }}`

На выход sub-workflow возвращает `{ type, confidence }`.

**Normalize classification.** Set-нода. Копирует `type` и `confidence` и считает поле `route`:

```text
если confidence < 0.8
   или type не входит в bug / task / feature
то route = unknown
иначе route = type в нижнем регистре
```

Именно `route`, а не сырой `type`, смотрит Switch.

**Route by type.** Switch по `$json.route`. Четыре правила: `bug`, `task`, `feature`, `unknown`. Fallback тоже ведёт в `Label needs-triage`.

**Label bug / Label task / Label feature.** GitHub, операция Edit Issue. Ставят один лейбл с тем же именем, что и тип. Номер Issue берётся из триггера.

**Comment bug / Comment task / Comment feature.** GitHub, Create Comment. Короткий текст: похоже на баг / задачу / фичу, лейбл поставлен.

**Label needs-triage.** GitHub, Edit Issue, лейбл `needs-triage`. После этой ноды комментария про тип нет: следующая связь идёт сразу в `First-time contributor?`.

**First-time contributor?** If: `author_association == NONE`. Если автор впервые в репозитории, ставятся лейблы типа и `first-time-contributor`, затем приветствие. Иначе сразу сохранение в таблицу. У тестовых Issues #9–#12 автор `quoax`, association не `NONE`, поэтому эта ветка на сдаче не срабатывала.

**Label first-time.** Edit Issue: лейбл маршрута (`needs-triage` или тип) плюс `first-time-contributor`.

**Greet first-time.** Комментарий с приветствием и ссылкой на `CONTRIBUTING.md`.

**Save processed issue.** Data Table Insert: номер, автор, `created_at`. После этого повторный webhook по тому же Issue остановится на `Already processed?`.

---

## 4. Сценарий Issue Classifier Sub-workflow

Отдельный сценарий без GitHub Trigger. Его вызывает только Execute Workflow из My workflow 5 (или ручной тест с полями `title` и `body`).

### Пайплайн

```text
When Called (title, body)
  → Classify Issue
        ↑ Classifier Model (gpt-5-mini)
        ↑ Issue Type Parser (JSON: type, confidence)
  → Return classification
```

### Ноды

**When Called.** Execute Workflow Trigger. Принимает два строковых поля: `title` и `body`.

**Classify Issue.** AI Agent. Промпт: классифицировать Issue по заголовку и телу, вернуть `bug` / `task` / `feature` и `confidence` от 0 до 1. Если текст расплывчатый, оставить лучшую догадку по типу, но поставить confidence ниже 0.8. Structured Output Parser включён.

**Classifier Model.** OpenAI Chat Model, `gpt-5-mini`, temperature `0.1`. Подключена к агенту как language model.

**Issue Type Parser.** Structured Output Parser. Схема из примера `{ "type": "bug", "confidence": 0.91 }`. Агент обязан вернуть объект этой формы, а не свободный текст.

**Return classification.** Set. На выход сценария отдаёт только два поля:

- `type` = `$json.output.type`
- `confidence` = `$json.output.confidence`

Именно этот объект видит нода `Call classifier` в основном сценарии.

Пример уверенного ответа (Issue #9, Exec. ID 8): `type: bug`, `confidence: 0.95`.

Пример неуверенного ответа (Issue #12, Exec. ID 23): `type: bug`, `confidence: 0.3`. Тип — догадка модели, но порог 0.8 не пройден.

---

## 5. Сценарий Weekly Issue Stats

Собирает Issues за последние 7 дней, группирует, сравнивает с прошлой неделей, сохраняет строку, пишет AI-комментарий и отправляет письмо.

### Пайплайн

```text
Monday 09:00  (или ручной Execute workflow)
  → Week range
      → Fetch bug issues
      → Fetch task issues
      → Fetch feature issues
      → Fetch needs-triage issues
  → Merge weekly issues
    → Group by type and author
      → Get saved weeks
        → Compute weekly delta
          → Save this week
            → AI comment
                  ↑ Comment model (gpt-5-mini)
              → Build email
                → Send weekly report
```

### Ноды

**Monday 09:00.** Schedule Trigger, cron `0 9 * * 1`. В настройках сценария timezone `Europe/Moscow`. Для проверки сценарий можно запустить кнопкой **Execute workflow**, cron при этом остаётся.

**Week range.** Set. Считает окно:

- `since` = сейчас минус 7 дней
- `until` = сейчас

Эти две даты дальше идут в запросы GitHub и в фильтр Code node.

**Fetch bug issues / Fetch task issues / Fetch feature issues / Fetch needs-triage issues.** Четыре HTTP Request GET на `https://api.github.com/repos/quoax/ITMOv2/issues`. Общие query-параметры: `state=all`, `since={{ Week range.since }}`, `per_page=100`. Отличие только в `labels`: `bug`, `task`, `feature` или `needs-triage`. Авторизация Bearer. Заголовки `Accept: application/vnd.github+json` и `User-Agent`. Execute Once: один запрос на ноду, даже если на входе несколько items.

Параметр GitHub `since` отбирает Issues, обновлённые после даты. Точный отбор «создан внутри окна» делает Code node по `created_at`.

**Merge weekly issues.** Merge, режим Append, 4 входа. Склеивает ответы четырёх запросов в один поток.

**Group by type and author.** Code, Run Once for All Items. Что делает код:

1. Разворачивает ответы GitHub в плоский список Issues.
2. Отбрасывает pull request и записи без `number`.
3. Оставляет только Issues, у которых `created_at` попадает в `[since, until]`.
4. Убирает дубли по номеру (один Issue может прийти из нескольких запросов, если на нём несколько лейблов).
5. Тип берёт по лейблам с приоритетом: `needs-triage`, затем `bug`, затем `task`, затем `feature`.
6. Считает `byType` и `byAuthor`.
7. Собирает HTML: период, всего Issues, таблица по типу, таблица по автору, список Issues.

На выход один item: `since`, `until`, `total`, `byType`, `byAuthor`, `issues`, `html`.

**Get saved weeks.** Data Table `weekly_issue_stats`, Get, Return All. Читает все сохранённые недели, включая тестовую `2026-W51`.

**Compute weekly delta.** Code. Строит ключ текущей недели вида `2026-W52`. Из строк таблицы выбирает прошлую неделю: максимальный `week_key`, который не равен текущему. Считает:

```text
Δ = текущее значение − значение прошлой недели
```

для `total`, `bug`, `task`, `feature`, `needs_triage`. Добавляет в HTML таблицу «Изменения к прошлой неделе». Собирает текстовый `llm_prompt` с цифрами текущей недели, прошлой недели и Δ.

**Save this week.** Data Table Upsert по `week_key`. Если строка этой недели уже есть, она обновляется. Пишутся `week_key`, период, счётчики, `by_author`, `saved_at`.

**AI comment.** Basic LLM Chain. Промпт берётся из `Compute weekly delta.llm_prompt`. Модель должна написать 3–5 предложений на русском: что выросло или снизилось и на что обратить внимание.

**Comment model.** OpenAI Chat Model, `gpt-5-mini`, temperature `0.2`. Подключена к Basic LLM Chain.

**Build email.** Code. Берёт HTML статистики и Δ, добавляет блок `<h3>AI-комментарий недели</h3>` с текстом модели.

**Send weekly report.** Gmail, Send Message, HTML. Кому: `bannamodu8@gmail.com`. Тема: `Еженедельная статистика Issues {since} — {until}`. Тело: `{{ $json.html }}`.

---

## 6. Ответы на вопросы ревьювера

Ниже каждый вопрос из README. После ответа — куда кликнуть в n8n, чтобы это показать.

### 6.1. Как классификатор возвращает тип и confidence и как Switch выбирает ветку

Классификатор живёт в **Issue Classifier Sub-workflow**. Агент `Classify Issue` читает `title` и `body`. Parser заставляет модель вернуть JSON `{ type, confidence }`. Нода `Return classification` отдаёт родителю только эти два поля.

В **My workflow 5** нода `Normalize classification` считает `route`:

- если `confidence >= 0.8` и тип один из `bug` / `task` / `feature`, то `route` равен типу;
- иначе `route = unknown`.

Нода `Route by type` сравнивает `$json.route` с правилами Switch. Совпавшая ветка ставит лейбл. Для `bug` / `task` / `feature` после лейбла идёт комментарий.

**Как показать в n8n**

1. Открыть [Issue Classifier Sub-workflow](https://bannamodu8.app.n8n.cloud/workflow/Y2GHL69Kyy6CwF5X).
2. Показать связку `Classify Issue` + `Issue Type Parser` + `Return classification`.
3. Executions → запуск **8** (или 13 / 18) → нода `Return classification` → справа `type` и `confidence`.
4. Открыть [My workflow 5](https://bannamodu8.app.n8n.cloud/workflow/EVN8Ry0ctt9L5cVq).
5. Показать `Normalize classification` (формула `route`) и `Route by type` (четыре правила).
6. Executions → запуск **7** → `Call classifier` справа `bug` / `0.95` → `Label bug` справа Issue #9 с лейблом `bug`.
7. На GitHub открыть [#9](https://github.com/quoax/ITMOv2/issues/9), [#10](https://github.com/quoax/ITMOv2/issues/10), [#11](https://github.com/quoax/ITMOv2/issues/11): лейбл и комментарий на месте.

Скриншоты уже собраны в `executions.md`: запуски 7, 8, 12, 13, 17, 18.

### 6.2. Почему Issue попал в needs-triage и почему на него нет комментария

Тестовый Issue [#12](https://github.com/quoax/ITMOv2/issues/12) называется «Что-то не так», тело пустое. Классификатор всё равно выбрал лучшую догадку `bug`, но поставил `confidence: 0.3`.

`Normalize classification` видит `0.3 < 0.8` и ставит `route = unknown`. Switch уходит в ветку `unknown` → `Label needs-triage`. После этой ноды нет Comment-ноды: поток сразу идёт в `First-time contributor?` и затем в `Save processed issue`. Поэтому на #12 есть лейбл `needs-triage` и нет комментария вида «похоже на баг».

Порог 0.8 задан в формуле `route`, не в Switch. Даже если модель угадала тип, низкий confidence всё равно даёт `needs-triage`.

**Как показать в n8n**

1. Executions → **My workflow 5**, запуск **22**.
2. Нода `Call classifier`: справа `confidence: 0.3`.
3. Нода `Normalize classification`: `route` должен быть `unknown`.
4. Нода `Route by type`: сработала ветка `unknown`.
5. Нода `Label needs-triage`: справа Issue #12, в `labels` есть `needs-triage`.
6. На холсте видно: от `Label needs-triage` нет стрелки в Comment.
7. Executions → **Issue Classifier Sub-workflow**, запуск **23** → `Return classification`: `bug` и `0.3`.
8. На GitHub открыть [#12](https://github.com/quoax/ITMOv2/issues/12): лейбл `needs-triage`, комментария классификатора нет.

Скриншоты: `executions.md`, запуски 22 и 23.

### 6.3. Как основной сценарий вызывает Sub-workflow и что передаётся между ними

В My workflow 5 нода `Call classifier` имеет тип Execute Workflow. В параметрах выбран сценарий **Issue Classifier Sub-workflow** (By ID `Y2GHL69Kyy6CwF5X`). Source = Database. Workflow Inputs заданы явно:

| Поле | Откуда берётся |
|---|---|
| `title` | `Github Trigger` → `body.issue.title` |
| `body` | `Github Trigger` → `body.issue.body`, если тела нет — пустая строка |

Wait For Sub-Workflow Completion включён. Пока классификатор не закончит, основной сценарий не идёт в Normalize.

В sub-workflow вход принимает `When Called`. Выход `Return classification` возвращает `{ type, confidence }`. Этот объект становится выходом `Call classifier`. Дальше его читает `Normalize classification`.

На каждый открытый Issue в Executions появляются две строки: My workflow 5 и Issue Classifier Sub-workflow. Внутри запуска My workflow 5 у `Call classifier` есть ссылка **View sub-execution**.

**Как показать в n8n**

1. My workflow 5 → нода `Call classifier`: Workflow = Issue Classifier Sub-workflow, поля `title` и `body`, Wait включён.
2. Запуск **7** → `Call classifier` → **View sub-execution**. Откроется запуск классификатора (для бага это **8**).
3. В sub-execution: вход `When Called` с title/body Issue #9, выход `Return classification` с `bug` / `0.95`.
4. Issue Classifier Sub-workflow → `When Called`: объявлены входы `title` и `body`.
5. Список Executions: пары 7+8, 12+13, 17+18, 22+23.

### 6.4. Какие запросы к GitHub API собирают статистику и как Code node её группирует

Четыре одинаковых GET-запроса:

```text
GET https://api.github.com/repos/quoax/ITMOv2/issues
  ?state=all
  &labels=<bug|task|feature|needs-triage>
  &since=<начало окна>
  &per_page=100
```

Окно задаёт `Week range`: последние 7 дней. Ответы склеивает `Merge weekly issues`.

`Group by type and author` не доверяет одному только `since` GitHub. Код ещё раз фильтрует по `created_at`, выкидывает PR и дубли, назначает тип по лейблам, считает количество по типу и по автору, собирает HTML-таблицы.

**Как показать в n8n**

1. Открыть [Weekly Issue Stats](https://bannamodu8.app.n8n.cloud/workflow/L1yVg46JgbK9Iv13).
2. Нода `Monday 09:00`: cron `0 9 * * 1`. Settings сценария: timezone `Europe/Moscow`.
3. Нода `Week range`: поля `since` и `until`.
4. Любая Fetch-нода: URL, `labels`, `since`, Bearer Auth.
5. Executions → запуск **31**:
   - `Fetch bug issues` — справа массив Issue с лейблом `bug`;
   - `Group by type and author` — справа `byType`, `byAuthor`, `issues`, `html`.
6. В письме те же таблицы: по типу, по автору, список Issues.

Скриншоты запуска 31 лежат в `executions.md`.

### 6.5. Со звёздочкой: откуда данные прошлой недели и на основе чего LLM пишет аннотацию

Данные прошлой недели лежат в Data Table `weekly_issue_stats`. Для сдачи прошлую неделю сымитировали строкой `2026-W51` (это прямо разрешено в README). Текущий запуск записал `2026-W52`.

Цепочка:

1. `Get saved weeks` читает все строки таблицы.
2. `Compute weekly delta` берёт текущие счётчики из `Group by type and author`.
3. Прошлой неделей считается строка с наибольшим `week_key`, отличным от текущего. Для запуска 31 это `2026-W51`.
4. Δ = текущие числа минус числа прошлой недели. Для сдачи получилось: total `+1`, bug `-1`, task `0`, feature `+1`, needs-triage `+1`.
5. Та же Code-нода собирает `llm_prompt`: цифры текущей недели, цифры прошлой, авторы, Δ и просьба написать 3–5 предложений.
6. `AI comment` (Basic LLM Chain) получает только этот промпт. Модель не ходит в GitHub сама: она видит уже посчитанные статистику и Δ.
7. `Build email` вставляет ответ модели в HTML под заголовком «AI-комментарий недели».
8. `Save this week` записывает текущую неделю в таблицу, чтобы следующий запуск мог сравниться уже с ней.

**Как показать в n8n**

1. Data tables → `weekly_issue_stats`: две строки, `2026-W51` и `2026-W52`.
2. Запуск **31** → `Get saved weeks`: на входе/выходе видны сохранённые недели.
3. `Compute weekly delta`: справа `previous`, `delta`, `week_key`, `llm_prompt`.
4. `Save this week`: upsert строки текущей недели.
5. `AI comment`: справа текст аннотации.
6. Письмо `gmail-weekly-report.png`: таблица «Изменения к прошлой неделе» и блок «AI-комментарий недели».

---

## 7. Как подтвердить каждый критерий оценки

Критерии бинарные и идут по порядку. Ниже для каждого: что должно быть видно и где это открыть.

### Критерий 1. Issue классифицируется как bug / task / feature, лейбл стоит (2 балла)

**Что показать.** В репозитории у #9 лейбл `bug`, у #10 `task`, у #11 `feature`. В Executions видно, что классификатор вернул этот тип с confidence ≥ 0.8 и Switch поставил лейбл.

**Где в n8n.** My workflow 5 → Executions **7**, **12**, **17** → ноды `Call classifier` и `Label bug` / `Label task` / `Label feature`.

**Где ещё.** GitHub Issues #9–#11. Файл `executions.md`.

### Критерий 2. confidence < 0.8 → лейбл needs-triage (1 балл)

**Что показать.** Issue #12, confidence `0.3`, лейбл `needs-triage`, комментария классификатора нет.

**Где в n8n.** Запуск **22**: `Call classifier`, `Label needs-triage`. Запуск **23**: `Return classification`.

**Где ещё.** [Issue #12](https://github.com/quoax/ITMOv2/issues/12).

### Критерий 3. Классификатор в Sub-workflow, вызов через Execute Workflow (2 балла)

**Что показать.** В My workflow 5 нет AI Agent. Есть `Call classifier` типа Execute Workflow. Отдельный сценарий Issue Classifier Sub-workflow возвращает `type` и `confidence`. Поведение для трёх типов и для needs-triage то же, что требовалось в части 1.

**Где в n8n.** Холст My workflow 5 → `Call classifier`. Холст Issue Classifier Sub-workflow. Пары запусков 7/8, 12/13, 17/18, 22/23. Кнопка View sub-execution.

### Критерий 4. Cron настроен, GitHub API вернул данные за неделю (2 балла)

**Что показать.** Нода `Monday 09:00` с cron `0 9 * * 1`, timezone Europe/Moscow, сценарий опубликован. В запуске 31 четыре Fetch-ноды вернули Issues.

**Где в n8n.** Weekly Issue Stats → `Monday 09:00`. Settings → Timezone. Executions **31** → `Fetch bug issues` (и при необходимости остальные Fetch). На холсте от `Week range` четыре стрелки к Fetch-нодам.

Ручной запуск для проверки разрешён README. Cron при этом должен быть виден в ноде расписания.

### Критерий 5. Code node группирует по типу и по автору (2 балла)

**Что показать.** Нода `Group by type and author`, режим Run Once for All Items. На выходе объекты `byType` и `byAuthor`. В письме две таблицы с теми же разрезами.

**Где в n8n.** Запуск **31** → `Group by type and author` → вкладка JSON справа. Код открывается двойным кликом по ноде.

### Критерий 6. HTML-письмо пришло через Gmail node (2 балла)

**Что показать.** Запуск **31** → `Send weekly report` завершился успешно, справа id письма. В Gmail `bannamodu8@gmail.com` лежит HTML-письмо со статистикой.

**Где ещё.** `gmail-weekly-report.png`, раздел Send weekly report в `executions.md`.

### Критерий 7. Статистика недели сохраняется в Data Table (1 балл)

**Что показать.** После запуска в `weekly_issue_stats` есть строка текущей недели. Нода `Save this week` сделала upsert.

**Где в n8n.** Data tables → `weekly_issue_stats`. Запуск **31** → `Save this week`.

### Критерий 8. В письме Δ к прошлой неделе из Data Table (2 балла)

**Что показать.** В таблице минимум две недели. `Compute weekly delta` взял прошлую строку и посчитал разницу. В письме блок «Изменения к прошлой неделе» с колонками «Сейчас», «Прошлая неделя», «Δ».

**Где в n8n.** Data Table с `2026-W51` и `2026-W52`. Запуск **31** → `Get saved weeks` и `Compute weekly delta`. Письмо.

### Критерий 9. Блок «AI-комментарий недели» (2 балла)

**Что показать.** Нода `AI comment` типа Basic LLM Chain. Промпт содержит статистику и Δ. В письме есть заголовок «AI-комментарий недели» и текст модели.

**Где в n8n.** Запуск **31** → `AI comment` (текст справа) и `Compute weekly delta` (`llm_prompt`). Письмо.

---

## 8. Как заново показать работу проверяющему

Перед демо открыть n8n под аккаунтом, где лежат сценарии. My workflow 5 и Weekly Issue Stats должны быть **Published / Active**. Sub-workflow тоже опубликован.

Важно про дедупликацию: Issues **9–12 уже есть** в `processed_issues`. Если снова открыть тот же номер, My workflow 5 остановится на `Already processed?`. Для живого показа классификации нужен **новый** Issue.

### 8.1. Показать уже сделанные запуски, ничего не запуская

1. Overview → три сценария со скрина.
2. Executions → фильтр по workflow.
3. Открыть запуски 7, 12, 17, 22, 31 и кликать ноды, как в разделах 6 и 7.
4. Data tables → `processed_issues` и `weekly_issue_stats`.
5. GitHub → Issues #9–#12.
6. Почта → письмо со статистикой.

Этого достаточно, если ревьювер смотрит сдачу по скриншотам и журналу.

### 8.2. Живая классификация bug / task / feature

1. Убедиться, что My workflow 5 опубликован (зелёный статус).
2. На GitHub создать новый Issue с явным текстом, например:
   - баг: заголовок «Кнопка сохранения падает», тело «Шаги: открыть форму, нажать Save. Ожидал сохранение, получил ошибку.»;
   - задача: «Обновить README», тело «Нужно дописать раздел установки.»;
   - фича: «Добавить тёмную тему», тело «Хочу переключатель темы в настройках.».
3. Подождать несколько секунд. В n8n: Executions → новая пара My workflow 5 + Issue Classifier Sub-workflow.
4. Открыть запуск My workflow 5, кликнуть `Call classifier`, `Route by type`, нужную Label-ноду.
5. Обновить Issue на GitHub: появился лейбл и комментарий.
6. Data tables → `processed_issues`: появилась строка с новым номером.

Если webhook не пришёл: My workflow 5 должен быть Active; в репозитории GitHub должен быть webhook от n8n; у Issue action именно `opened`.

### 8.3. Живой needs-triage

1. Создать новый Issue с расплывчатым текстом: заголовок «Что-то не так», тело пустое или «помогите».
2. Дождаться пары запусков.
3. В sub-workflow показать `confidence < 0.8`.
4. В основном сценарии показать `route = unknown` и `Label needs-triage`.
5. На GitHub: лейбл `needs-triage`, комментария классификатора нет.

Модель иногда ставит высокий confidence даже короткому тексту. Если так вышло, создать ещё один максимально пустой Issue.

### 8.4. Показать, что повторно Issue не обрабатывается

1. Взять Issue, который уже есть в `processed_issues`.
2. На GitHub закрыть и снова открыть его или добавить лейбл. Trigger может прислать событие, но `If` пропустит только `opened`, а `Already processed?` остановит уже известный номер.
3. В новом запуске My workflow 5 кликнуть `Already processed?`: выход true, `Call classifier` не выполнялся.

### 8.5. First-time contributor (дополнение с занятия)

Срабатывает только если `author_association == NONE`, то есть Issue открыл человек без роли в репозитории. Тестовые Issues открывал владелец `quoax`, поэтому ветка не включалась. Чтобы показать её, нужен Issue от другого GitHub-аккаунта, которого нет в collaborators. Тогда после классификации выполнятся `Label first-time` и `Greet first-time`.

### 8.6. Недельная статистика, Δ и AI-комментарий

Понедельник ждать не нужно.

1. Открыть [Weekly Issue Stats](https://bannamodu8.app.n8n.cloud/workflow/L1yVg46JgbK9Iv13).
2. Показать `Monday 09:00` и cron, даже если запуск будет ручным.
3. Нажать **Execute workflow** (или Test workflow) на холсте.
4. Дождаться зелёного завершения. Открыть этот запуск в Executions.
5. По очереди кликнуть:
   - `Week range` — период;
   - `Fetch bug issues` — ответ GitHub;
   - `Group by type and author` — `byType` и `byAuthor`;
   - `Get saved weeks` — строки из Data Table;
   - `Compute weekly delta` — `previous` и `delta`;
   - `Save this week` — запись текущей недели;
   - `AI comment` — текст модели;
   - `Send weekly report` — успех Gmail.
6. Открыть почту `bannamodu8@gmail.com`: новое HTML-письмо.
7. Открыть Data Table `weekly_issue_stats`: строка текущей недели обновилась.

Повторный ручной запуск в ту же ISO-неделю сделает upsert той же строки `week_key`. Прошлой неделей останется предыдущий `week_key`. Письмо придёт ещё раз.

Если Gmail-нода красная: открыть Credentials → Gmail account и заново пройти OAuth. Если Fetch красные: проверить Bearer Auth account и доступ токена к `quoax/ITMOv2`.

### 8.7. Короткий маршрут демо на 5–7 минут

1. Overview: три сценария.
2. GitHub: Issues #9–#12.
3. Executions 7 и 8: классификатор вернул `bug` / `0.95`, Switch поставил лейбл, sub-workflow вызывался с title/body.
4. Executions 22 и 23: confidence `0.3`, лейбл `needs-triage`, комментария нет.
5. Weekly Issue Stats: cron, четыре Fetch, Code grouping.
6. Data Table: две недели.
7. Письмо: таблицы, Δ, AI-комментарий.
8. По желанию ревьювера: создать один новый Issue или нажать Execute workflow на Weekly Issue Stats.

---

## 9. Полезные мелочи на защите

- Workflow 1 в n8n называется **My workflow 5**. Это тот же основной сценарий из README.
- Классификатор возвращает тип даже при низкой уверенности. Решение «это needs-triage» принимает основной сценарий по порогу 0.8.
- Комментарий не пишется только в ветке `needs-triage`. Уверенные типы получают комментарий.
- GitHub `since` в Issues API смотрит на дату обновления. Финальный недельный отбор по дате создания делает Code node.
- `needs-triage` в статистике считается отдельным типом и имеет приоритет над `bug` / `task` / `feature`, если на Issue висят оба лейбла.
- Письмо уходит на `bannamodu8@gmail.com`. Если ревьювер хочет увидеть отправку, после ручного запуска Weekly Issue Stats нужно открыть этот ящик.
- JSON в репозитории — экспорт тех же трёх сценариев. Credentials в JSON не содержат секретов, только имена и id.
