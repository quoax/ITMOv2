# Сдача практики 7.1: ассистент код-ревью в n8n

Этот файл нужен для сдачи и для устной проверки. Здесь: готовность пакета, схема сценария, ответы на вопросы ревьювера и как показать каждый критерий на n8n и GitHub.

Инстанс n8n: [https://bannamodu8.app.n8n.cloud](https://bannamodu8.app.n8n.cloud)

Рабочий сценарий: [My workflow 4](https://bannamodu8.app.n8n.cloud/workflow/e3GEuPhxzNRuLKip)

Тестовый PR: [https://github.com/quoax/ITMOv2/pull/8](https://github.com/quoax/ITMOv2/pull/8)

Репозиторий: [https://github.com/quoax/ITMOv2](https://github.com/quoax/ITMOv2)

---

## 1. Проверка пакета сдачи

По README для сдачи нужны три вещи.

| Требование | Статус | Где лежит |
|---|---|---|
| Экспорт доработанного сценария в JSON | есть | `practices/practice_07.1/HW_7/My workflow 4.json` |
| Ссылка на тестовый PR с комментариями ассистента | есть | `practices/practice_07.1/HW_7/pr-link.txt` → [PR #8](https://github.com/quoax/ITMOv2/pull/8) |
| Скриншоты Executions по шагам | есть | `HW_7/01-execution-pr-opened.png`, `02-execution-make-other-ai-review.png`, `03-execution-repeat-make-ai-review.png` |
| Содержимое Data Table для шагов 2–3 | есть | `HW_7/04-data-table-reviewed-prs.png` |

На PR #8 видны:

- review основной модели после открытия PR;
- комментарий `/make_other_ai_review` и review второй модели;
- комментарий `/make_ai_review` без третьего review;
- inline-комментарии к строкам `app.py:15` и `utils.py:9`.

Скриншоты Executions сняты общим планом: на них видны дата запуска и зелёный статус, имена нод мелкие. На защите лучше открыть те же запуски в живом n8n и приблизить схему. Запуски **2**, **3** и **4** в журнале сохранились.

Сценарий **My workflow 4** опубликован, оба GitHub Trigger активны.

---

## 2. Где что открыть

| Что | Где |
|---|---|
| Сценарий | n8n → Overview → **My workflow 4** |
| Журнал запусков | внутри сценария вкладка **Executions**, либо левое меню **Executions** |
| Таблица состояния | n8n → **Data tables** → `reviewed_prs` |
| Тестовый PR | GitHub → `quoax/ITMOv2` → Pull requests → **#8** |
| Inline-комментарии | PR #8 → вкладка **Files changed** или Conversation, блоки с кодом |

ID сценария: `e3GEuPhxzNRuLKip`.
ID таблицы: `TyZ4I9S3BikAJTks`.

Запуски сдачи:

| Exec. ID | Когда | Что произошло |
|---|---|---|
| **2** | 23 дек, 21:28 GMT+3 | открыли PR #8, PRIMARY-ревью |
| **3** | 23 дек, 21:31 GMT+3 | `/make_other_ai_review`, SECONDARY-ревью |
| **4** | 23 дек, 21:32 GMT+3 | повторный `/make_ai_review`, сценарий остановился на таблице |

В таблице `reviewed_prs` для сдачи важны две строки PR #8:

- `pr_id = 6009355045`, `command = pr_opened`, `model = PRIMARY openai/gpt-5.2`
- тот же `pr_id`, `command = /make_other_ai_review`, `model = SECONDARY openai/gpt-4o-mini`

Позже в таблицу попала ещё строка PR #13: это авто-ревью другого открытого PR, к сдаче 7.1 оно не относится.

---

## 3. Схема workflow

Сценарий слушает два события GitHub в `quoax/ITMOv2`: открытие Pull Request и новый комментарий. Дальше оба входа сходятся в одну цепочку: карточка PR, решение о дедупликации, diff, блоки кода, выбор модели, публикация review, запись в таблицу.

```text
PR Trigger1
  → PR opened?
    → Normalize PR ─────────────────────────┐
                                            │
Comment Trigger                             │
  → PR comment created?                     │
    → Normalize Comment                     │
      → Known command? ─────────────────────┤
                                            ▼
                                         Get PR
                                           → Build Context
                                             → Need dedup?
                                                 да (/make_ai_review)
                                                   → PR not reviewed yet?
                                                       строка есть  → стоп
                                                       строки нет   → Get file's PR info
                                                 нет (opened / other review)
                                                   → Get file's PR info
                                             → Parse Diff Blocks
                                               → Second model?
                                                   secondary → Secondary Review Agent
                                                                ↑ Secondary Chat Model (gpt-4o-mini)
                                                   иначе     → Code Review Agent1
                                                                ↑ OpenAI Chat Model1 (gpt-5.2)
                                               → Build Inline Review
                                                 → Post Inline Review
                                                   → Save PR to Data Table
```

Открытие PR и `/make_other_ai_review` таблицу не проверяют. `/make_ai_review` проверяет: если `pr_id` уже есть в `reviewed_prs`, ревью не запускается.

### Ноды

**PR Trigger1.** GitHub Trigger. Репозиторий `quoax/ITMOv2`, событие `pull_request`. Срабатывает на открытие, обновление, закрытие PR. Дальше фильтр оставляет только создание.

**PR opened?** If. Условие: `body.action == opened`. Обновление ветки и закрытие PR сценарий игнорирует. Это требование занятия: основной флоу запускается только при открытии PR.

**Normalize PR.** Code. Из webhook собирает единый контекст: `owner`, `repo`, `full_name`, `pr_number`, `pr_id`, `head_sha`, `command = pr_opened`, `model = primary`.

**Comment Trigger.** GitHub Trigger. Событие `issue_comment`. Ловит комментарии и к Issue, и к PR.

**PR comment created?** If. Два условия сразу: комментарий создан (`action == created`) и у issue есть поле `pull_request`. Комментарии к обычным Issue из практики 7.2 сюда не проходят дальше по смыслу этой проверки; если поле есть, это комментарий к PR.

**Normalize Comment.** Code. Читает текст комментария целиком после `trim`. Ровно `/make_ai_review` → `command = /make_ai_review`, `model = primary`. Ровно `/make_other_ai_review` → `command = /make_other_ai_review`, `model = secondary`. Любой другой текст даёт пустой `command`.

**Known command?** If. Пропускает дальше только непустой `command`. Обычный комментарий в PR сценарий не ревьюит.

**Get PR.** HTTP Request GET ` /repos/{full_name}/pulls/{pr_number}`. Нужен настоящий `id` PR и актуальный `head.sha`. Для комментария номер PR известен, а `pr_id` и SHA на этом шаге ещё пустые.

**Build Context.** Code. Склеивает нормализованный вход с ответом Get PR: подставляет `pr_id`, `pr_number`, `head_sha`, `pr_title`.

**Need dedup?** If. Если `command == /make_ai_review`, поток идёт в проверку таблицы. Иначе сразу к скачиванию diff. Поэтому открытие PR и вторая модель не блокируются уже проверенным PR.

**PR not reviewed yet?** Data Table, операция `rowNotExists` по `pr_id`. Если строки с таким `pr_id` нет, нода отдаёт item дальше. Если строка есть, выход пустой, выполнение заканчивается. Модель не вызывается, GitHub review не публикуется.

**Get file's PR info.** HTTP Request GET того же PR с заголовком `Accept: application/vnd.github.v3.diff`. Ответ — текст unified diff.

**Parse Diff Blocks.** Code. Режет diff на hunks. Новый файл начинается с `diff --git`. Путь берётся из строки `+++ b/...`. Каждый заголовок `@@ -старые +новые @@` открывает блок. Для блока запоминаются:

- `path` — файл;
- `comment_line` — строка для комментария;
- `comment_side` — `RIGHT`, если в блоке есть новые строки, иначе `LEFT` для чистого удаления;
- `text` — сам hunk.

На выход один item: контекст PR, полный `diff`, массив `blocks` и текст `blocks_text` для промпта модели.

**Second model?** If. Если `model == secondary`, управление идёт во вторую модель. Иначе — в основную.

**OpenAI Chat Model1.** Chat Model основной ветки: `openai/gpt-5.2`. Подключена к `Code Review Agent1`.

**Code Review Agent1.** AI Agent. Промпт: ревьюить только переданные блоки, на каждый блок вернуть один inline-комментарий, ответ строго JSON `{ summary, comments: [{ path, line, side, body }] }`. В промпте указано, что это PRIMARY-модель.

**Secondary Chat Model.** Chat Model второй ветки: `openai/gpt-4o-mini`. Это другая модель, не `gpt-5.2`.

**Secondary Review Agent.** Такой же агент, как основной, но в промпте указано SECONDARY (`gpt-4o-mini`). Блоки те же.

**Build Inline Review.** Code. Достаёт JSON из ответа модели. Для каждого блока из `Parse Diff Blocks` собирает комментарий: `path`, `line`, `side` берутся из блока, `body` — из ответа модели. Если модель не попала в ключ `path:line:side`, подставляется `summary`. Собирает тело GitHub Review: `commit_id = head_sha`, `event = COMMENT`, общий текст `AI review (PRIMARY|SECONDARY …, команда)` плюс массив `comments`.

**Post Inline Review.** HTTP Request POST `/repos/{full_name}/pulls/{pr_number}/reviews`. GitHub создаёт review и вешает каждый комментарий на указанный файл и строку.

**Save PR to Data Table.** Data Table Insert в `reviewed_prs`: `pr_id`, `pr_number`, `repo`, `command`, `model`. После этого повторный `/make_ai_review` к тому же PR увидит строку и остановится.

---

## 4. Ответы на вопросы ревьювера

### 4.1. Как выбирается модель для `/make_other_ai_review` и чем отличаются результаты двух моделей

Текст комментария разбирает `Normalize Comment`. Строка `/make_other_ai_review` ставит `model = secondary`. Нода `Second model?` видит `secondary` и отправляет item в `Secondary Review Agent`. У этого агента модель `openai/gpt-4o-mini`.

Открытие PR и `/make_ai_review` ставят `model = primary`. Тогда `Second model?` идёт в `Code Review Agent1` с `openai/gpt-5.2`.

Обе модели получают одни и те же блоки diff и одну и ту же JSON-схему. Отличаются имя модели и текст ответа.

На PR #8 это видно так:

- PRIMARY `gpt-5.2`: длинный разбор. SQL-инъекция в `load_user`, утечка файлового дескриптора в `read_file`, command injection в `os.system`, конкретные замены.
- SECONDARY `gpt-4o-mini`: короткий разбор. Тоже SQL injection и `os.system`, без детальных рекомендаций.

**Как подтвердить**

1. n8n → My workflow 4 → Editor. Показать `Normalize Comment`, `Second model?`, две пары агент+модель.
2. Открыть `OpenAI Chat Model1`: модель `openai/gpt-5.2`.
3. Открыть `Secondary Chat Model`: модель `openai/gpt-4o-mini`.
4. Executions → запуск **3**. Кликнуть `Normalize Comment`: `command = /make_other_ai_review`, `model = secondary`. Кликнуть `Second model?`: сработала ветка secondary. Кликнуть `Secondary Review Agent`: ответ второй модели.
5. GitHub → PR #8. Сравнить два review: заголовки `PRIMARY openai/gpt-5.2` и `SECONDARY openai/gpt-4o-mini`, длина комментариев к `app.py` и `utils.py`.

### 4.2. Где хранится состояние и как сценарий решает, запускать ревью или нет

Состояние хранится в Data Table `reviewed_prs`. Ключ решения — `pr_id`, настоящий GitHub id PR, не номер. Для PR #8 это `6009355045`.

Решение принимается в два шага:

1. `Need dedup?` смотрит команду. Таблица нужна только для `/make_ai_review`.
2. `PR not reviewed yet?` ищет строку с этим `pr_id`. Строки нет — ревью идёт. Строка есть — поток обрывается.

После успешной публикации `Save PR to Data Table` пишет новую строку. Открытие PR тоже пишет строку, поэтому следующий `/make_ai_review` к тому же PR уже считается повтором.

**Как подтвердить**

1. n8n → Data tables → `reviewed_prs`. Показать столбцы и строки с `pr_id`.
2. My workflow 4 → ноды `Need dedup?`, `PR not reviewed yet?`, `Save PR to Data Table`.
3. В `PR not reviewed yet?` показать таблицу `reviewed_prs`, операцию `rowNotExists`, фильтр `pr_id`.
4. Executions → запуск **2** → `Save PR to Data Table`: после PRIMARY-ревью появилась строка.

### 4.3. Что происходит при повторном `/make_ai_review` к тому же PR

На PR #8 после открытия уже есть строка в таблице. Комментарий `/make_ai_review` запускает сценарий: Comment Trigger → фильтры → Get PR → Build Context → Need dedup? (да) → PR not reviewed yet?. Таблица находит `pr_id`. Нода ничего не передаёт дальше. Diff не качается, модель не вызывается, новый review в PR не появляется.

Запуск при этом **успешный**: сценарий корректно решил ничего не делать. В журнале это короткий run, последняя нода — `PR not reviewed yet?`.

**Как подтвердить**

1. GitHub → PR #8. Есть комментарий `/make_ai_review`. После него нет третьего `AI review`. Есть только PRIMARY после открытия и SECONDARY после `/make_other_ai_review`.
2. n8n → Executions → запуск **4**. На схеме зелёные ноды доходят до `PR not reviewed yet?`, дальше `Get file's PR info` и агенты не выполнялись.
3. Кликнуть `PR not reviewed yet?`: выход пустой.
4. Кликнуть `Normalize Comment`: входной текст `/make_ai_review`.

Скриншот этого запуска: `HW_7/03-execution-repeat-make-ai-review.png`.

### 4.4. Звёздочка: как diff разбивается на блоки и как комментарии привязываются к строкам

`Get file's PR info` скачивает unified diff. `Parse Diff Blocks` идёт по строкам:

1. `+++ b/path` задаёт текущий файл.
2. Строка `@@ -old +new @@` начинает новый блок. Это один фрагмент изменённого кода.
3. Внутри блока считаются номера строк. Для комментария выбирается последняя добавленная строка на стороне `RIGHT`. Если блок только удаляет код, берётся сторона `LEFT`.

Модель получает список блоков с `path`, `line`, `side`. `Build Inline Review` не даёт модели самой выбирать файл: координаты берутся из разбора diff. `Post Inline Review` отправляет GitHub Review API массив комментариев с этими координатами. GitHub показывает каждый комментарий на конкретной строке во вкладке Files changed.

На PR #8 два файла и два hunk:

- `practices/practice_07.1/review-demo/app.py`, hunk `@@ -0,0 +1,15 @@`, комментарий на строке **15**;
- `practices/practice_07.1/review-demo/utils.py`, hunk `@@ -0,0 +1,9 @@`, комментарий на строке **9**.

Оба review, PRIMARY и SECONDARY, оставили по комментарию на каждый из этих блоков.

**Как подтвердить**

1. My workflow 4 → `Parse Diff Blocks`: в коде разбор `@@`.
2. Executions → запуск **2** → `Parse Diff Blocks`: справа `blocks` из двух элементов с path/line/side.
3. Тот же запуск → `Build Inline Review`: `comments_count = 2`.
4. GitHub → PR #8 → Files changed. Открыть `app.py` и `utils.py`: комментарий стоит на строке изменения, рядом виден фрагмент diff.
5. Conversation в PR тоже показывает эти inline-комментарии под общим текстом review.

---

## 5. Как показать каждый критерий оценки

Критерии идут по порядку. Ниже для каждого: что должно быть видно и что сделать руками.

### Критерий 1. `/make_other_ai_review` запускает вторую модель, результат в PR (2 балла)

**Что показать.** В PR #8 есть комментарий `/make_other_ai_review` и следом review `SECONDARY openai/gpt-4o-mini`. В Executions запуск **3** прошёл через `Secondary Review Agent`.

**Как показать на уже сделанной сдаче**

1. Открыть PR #8, найти комментарий `/make_other_ai_review`.
2. Показать review второй модели и inline-комментарии.
3. n8n → Executions → **3** → `Normalize Comment` и `Secondary Review Agent`.

**Как показать живьём, если ревьювер просит новый запуск**

1. Убедиться, что My workflow 4 опубликован.
2. Открыть PR #8 или любой открытый PR в `quoax/ITMOv2`.
3. Написать комментарий ровно `/make_other_ai_review`.
4. Подождать несколько секунд. В PR появится новый SECONDARY review.
5. В Executions открыть свежий запуск и показать ветку второй модели.

Эта команда таблицей не блокируется, её можно повторить даже на уже проверенном PR.

### Критерий 2. Data Table создана, id PR сохраняется после ревью (2 балла)

**Что показать.** Таблица `reviewed_prs` существует. После ревью в ней есть `pr_id` этого PR.

**Как показать**

1. n8n → Data tables → `reviewed_prs`.
2. Показать строки PR #8: `pr_id = 6009355045`, номер `8`, репозиторий `quoax/ITMOv2`.
3. Для связи с запуском: Executions → **2** → последняя нода `Save PR to Data Table`.
4. Скриншот таблицы: `HW_7/04-data-table-reviewed-prs.png`. На нём две строки PR #8. Если открыть таблицу сейчас, может быть ещё строка другого PR — для критерия достаточно строк #8.

### Критерий 3. Повторный `/make_ai_review` не запускает ревью (3 балла)

**Что показать.** В Executions видно, что сценарий дошёл до проверки таблицы и остановился. В PR нет нового review после повторной команды.

**Как показать на сдаче**

1. PR #8: комментарий `/make_ai_review`, после него нет третьего AI review.
2. Executions → запуск **4**.
3. Показать, что последняя выполненная нода — `PR not reviewed yet?`.
4. Открыть эту ноду: выход без items.
5. Скриншот: `HW_7/03-execution-repeat-make-ai-review.png`.

**Как показать живьём**

1. На PR, который уже есть в `reviewed_prs` (например #8), снова написать `/make_ai_review`.
2. Открыть новый запуск в Executions.
3. Показать ту же остановку на `PR not reviewed yet?`.
4. Обновить PR: нового AI review нет.

Чтобы отдельно показать **успешный** `/make_ai_review`, нужен PR, которого ещё нет в таблице:

1. Временно снять публикацию My workflow 4.
2. Открыть новый PR в `main`.
3. Снова опубликовать сценарий.
4. Написать `/make_ai_review` — ревью должно запуститься основной моделью.
5. Написать `/make_ai_review` ещё раз — второй запуск должен остановиться на таблице.

### Критерий 4. Комментарии точечно к каждому блоку изменённого кода (5 баллов)

**Что показать.** В PR комментарии стоят на строках изменённых файлов. Число inline-комментариев совпадает с числом блоков diff.

**Как показать**

1. PR #8 → Files changed.
2. Файл `app.py`: комментарий на строке 15, рядом SQL-конкатенация.
3. Файл `utils.py`: комментарий на строке 9, рядом `os.system`.
4. В n8n запуск **2** → `Parse Diff Blocks`: два блока. → `Build Inline Review`: два комментария.
5. Сказать: diff режется по `@@`, координаты блока становятся `path` + `line` + `side` в GitHub Review API.

На PR #8 каждый файл состоит из одного hunk, поэтому «каждый блок» совпадает с «каждый изменённый файл». Если ревьювер хочет больше блоков, нужен новый PR, где в одном файле два отдельных hunk или больше двух файлов.

---

## 6. Короткий маршрут демонстрации

Открыть три вкладки: My workflow 4, таблица `reviewed_prs`, PR #8.

1. Editor: два входа, общая цепочка, две модели, публикация review, запись в таблицу.
2. PR #8: PRIMARY review после открытия, inline на `app.py:15` и `utils.py:9`. Executions **2**.
3. PR #8: `/make_other_ai_review` и SECONDARY review. Показать, что тексты короче. Executions **3**, нода `Second model?`.
4. Data Table: `pr_id` PR #8.
5. PR #8: `/make_ai_review` без нового review. Executions **4**, остановка на `PR not reviewed yet?`.
6. Files changed: комментарий привязан к строке блока.

Если нужен живой полный прогон: новый PR в `quoax/ITMOv2` в `main`, дождаться PRIMARY, написать `/make_other_ai_review`, затем `/make_ai_review` и показать пропуск.

---

## 7. Что лежит в папке практики

| Файл | Зачем |
|---|---|
| `HW_7/My workflow 4.json` | экспорт сценария |
| `HW_7/pr-link.txt` | ссылка на тестовый PR |
| `HW_7/01-execution-pr-opened.png` | запуск открытия PR |
| `HW_7/02-execution-make-other-ai-review.png` | запуск второй модели |
| `HW_7/03-execution-repeat-make-ai-review.png` | повторный `/make_ai_review` |
| `HW_7/04-data-table-reviewed-prs.png` | содержимое `reviewed_prs` |
| `answer.md` | этот файл |
| `demo-for-reviewer.txt` | более ранняя шпаргалка |
| `README.md` | условие практики |
