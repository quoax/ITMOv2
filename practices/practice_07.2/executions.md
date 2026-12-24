# Запуски Executions для практики 7.2

Это записи в журнале запусков n8n. Каждая строка — один реальный запуск сценария. Номер — **Exec. ID**.

Когда создаётся Issue на GitHub, срабатывает **My workflow 5**. Он вызывает классификатор, поэтому рядом появляется ещё одна строка **Issue Classifier Sub-workflow**. Поэтому запуски идут парами.

## 7 — My workflow 5, баг #9

Открыли баг [#9](https://github.com/quoax/ITMOv2/issues/9). Основной сценарий принял Issue, вызвал классификатор, получил `bug` / `0.95`, поставил лейбл `bug` и написал комментарий.

### Call classifier

![Exec 7 — Call classifier, bug, confidence 0.95](scr/exec-07-call-classifier.png)

### Label bug

![Exec 7 — Label bug, issue #9](scr/exec-07-label-bug.png)

## 8 — Issue Classifier Sub-workflow для #9

Тот самый вызов классификатора для #9. На вход пришли `title` и `body`, на выход — `type: bug` и `confidence: 0.95`.

### Return classification

![Exec 8 — Return classification, bug, confidence 0.95](scr/exec-08-return-classification.png)

## 12 — My workflow 5, задача #10

Открыли задачу [#10](https://github.com/quoax/ITMOv2/issues/10). Сценарий поставил лейбл `task` и комментарий.

### Label task

![Exec 12 — Label task, issue #10](scr/exec-12-label-task.png)

## 13 — Issue Classifier Sub-workflow для #10

Классификатор для #10: `task` / `0.95`.

### Return classification

![Exec 13 — Return classification, task, confidence 0.95](scr/exec-13-return-classification.png)

## 17 — My workflow 5, фича #11

Открыли фичу [#11](https://github.com/quoax/ITMOv2/issues/11). Сценарий поставил лейбл `feature` и комментарий.

### Label feature

![Exec 17 — Label feature, issue #11](scr/exec-17-label-feature.png)

## 18 — Issue Classifier Sub-workflow для #11

Классификатор для #11: `feature` / `0.95`.

### Return classification

![Exec 18 — Return classification, feature, confidence 0.95](scr/exec-18-return-classification.png)

## 22 — My workflow 5, needs-triage #12

Открыли расплывчатый Issue [#12](https://github.com/quoax/ITMOv2/issues/12) «Что-то не так». Классификатор вернул низкий confidence `0.3`, поэтому сценарий поставил `needs-triage` и комментарий не писал.

### Call classifier

![Exec 22 — Call classifier, confidence 0.3](scr/exec-22-call-classifier.png)

### Label needs-triage

![Exec 22 — Label needs-triage, issue #12](scr/exec-22-label-needs-triage.png)

## 23 — Issue Classifier Sub-workflow для #12

Классификатор для #12: тип угадан как `bug`, но confidence `0.3`, поэтому Issue ушёл в `needs-triage`.

### Return classification

![Exec 23 — Return classification, bug, confidence 0.3](scr/exec-23-return-classification.png)

## 31 — Weekly Issue Stats

Ручной запуск еженедельной статистики (Exec. ID **31**). Сценарий забрал Issues за неделю, посчитал их по типу и автору, сравнил с прошлой неделей, сохранил статистику в Data Table, написал AI-комментарий и отправил письмо.

### Fetch bug issues

![Exec 31 — Fetch bug issues](scr/exec-31-fetch-bug-issues.png)

### Group by type and author

![Exec 31 — Group by type and author](scr/exec-31-group-by-type-and-author.png)

### Compute weekly delta

![Exec 31 — Compute weekly delta](scr/exec-31-compute-weekly-delta.png)

### Save this week

![Exec 31 — Save this week](scr/exec-31-save-this-week.png)

### AI comment

![Exec 31 — AI comment](scr/exec-31-ai-comment.png)

### Send weekly report

![Exec 31 — Send weekly report, Gmail success](scr/exec-31-send-weekly-report.png)

Полученное письмо в Gmail:

![Письмо с еженедельной статистикой](gmail-weekly-report.png)