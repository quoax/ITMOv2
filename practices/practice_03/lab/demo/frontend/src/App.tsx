import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  ApiError,
  fetchSubscribers,
  subscribe,
  unsubscribe,
  type Subscriber,
} from "./api";

const PAGE_SIZE = 5;

function validateName(value: string): string | null {
  const name = value.trim();
  if (!name) return "Введите имя подписчика. Поле не может быть пустым.";
  if (name.length > 120) return "Имя слишком длинное. Сократите его до 120 символов.";
  return null;
}

export default function App() {
  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [items, setItems] = useState<Subscriber[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<"asc" | "desc">("asc");
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [pendingRemoval, setPendingRemoval] = useState<Subscriber | null>(null);
  const [removing, setRemoving] = useState(false);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const loadList = useCallback(async (nextPage: number, nextSort: "asc" | "desc") => {
    setListLoading(true);
    setListError(null);
    try {
      const data = await fetchSubscribers((nextPage - 1) * PAGE_SIZE, PAGE_SIZE, nextSort);
      setItems(data.items);
      setTotal(data.total);
      const lastPage = Math.max(1, Math.ceil(data.total / PAGE_SIZE) || 1);
      if (nextPage > lastPage) {
        setPage(lastPage);
      }
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Не удалось загрузить список подписчиков.";
      setListError(message);
      setItems([]);
      setTotal(0);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList(page, sort);
  }, [loadList, page, sort]);

  const summary = useMemo(() => {
    if (total === 0) return "Показано 0 из 0";
    const from = (page - 1) * PAGE_SIZE + 1;
    const to = (page - 1) * PAGE_SIZE + items.length;
    return `Показано ${from}–${to} из ${total}`;
  }, [items.length, page, total]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const validation = validateName(name);
    if (validation) {
      setFieldError(validation);
      setFormError(null);
      setSuccess(null);
      return;
    }

    setSubmitting(true);
    setFieldError(null);
    setFormError(null);
    setSuccess(null);
    const trimmed = name.trim();
    try {
      await subscribe(trimmed);
      setName("");
      setSuccess(`Подписчик ${trimmed} добавлен в список.`);
      setPage(1);
      await loadList(1, sort);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Не удалось добавить подписчика.";
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmRemoval() {
    if (!pendingRemoval || removing) return;
    setRemoving(true);
    setFormError(null);
    try {
      await unsubscribe(pendingRemoval.email);
      setSuccess(`Подписчик ${pendingRemoval.email} удалён из списка.`);
      setPendingRemoval(null);
      await loadList(page, sort);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Не удалось отписать пользователя.";
      setFormError(message);
    } finally {
      setRemoving(false);
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }}>
      <Stack spacing={3}>
        <Box>
          <Typography variant="h1">Notify Mini</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Добавьте подписчика и сразу проверьте, что он появился в списке.
          </Typography>
        </Box>

        <Card variant="outlined">
          <CardContent>
            <Typography variant="h2" sx={{ mb: 2 }}>
              Новая подписка
            </Typography>
            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Stack spacing={2}>
                <TextField
                  id="subscriber-name"
                  label="Имя подписчика"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (fieldError) setFieldError(null);
                  }}
                  error={Boolean(fieldError)}
                  helperText={fieldError ?? "Обязательное поле"}
                  disabled={submitting}
                  fullWidth
                  autoComplete="off"
                />
                <Box>
                  <Button type="submit" variant="contained" disabled={submitting}>
                    {submitting ? "Подписываем…" : "Подписать"}
                  </Button>
                </Box>
              </Stack>
            </Box>
            {formError ? (
              <Alert
                severity="error"
                sx={{ mt: 2 }}
                action={
                  <Button color="inherit" size="small" onClick={() => setFormError(null)}>
                    Исправить
                  </Button>
                }
              >
                {formError}
              </Alert>
            ) : null}
            {success ? (
              <Alert severity="success" sx={{ mt: 2 }}>
                {success}
              </Alert>
            ) : null}
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ mb: 2, justifyContent: "space-between", alignItems: { xs: "stretch", sm: "center" } }}
            >
              <Typography variant="h2">Список подписчиков</Typography>
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel id="sort-label">Сортировка</InputLabel>
                <Select
                  labelId="sort-label"
                  id="sort"
                  label="Сортировка"
                  value={sort}
                  disabled={listLoading}
                  onChange={(event) => {
                    setSort(event.target.value as "asc" | "desc");
                    setPage(1);
                  }}
                >
                  <MenuItem value="asc">Сначала ранние</MenuItem>
                  <MenuItem value="desc">Сначала новые</MenuItem>
                </Select>
              </FormControl>
            </Stack>

            {listLoading ? (
              <Stack direction="row" spacing={1} role="status" sx={{ alignItems: "center" }}>
                <CircularProgress size={20} />
                <Typography>Загружаем список подписчиков…</Typography>
              </Stack>
            ) : null}

            {!listLoading && listError ? (
              <Alert
                severity="error"
                action={
                  <Button color="inherit" size="small" onClick={() => void loadList(page, sort)}>
                    Повторить
                  </Button>
                }
              >
                {listError}
              </Alert>
            ) : null}

            {!listLoading && !listError && total === 0 ? (
              <Typography color="text.secondary">
                Подписчиков пока нет. Добавьте первое имя в форме выше.
              </Typography>
            ) : null}

            {!listLoading && !listError && items.length > 0 ? (
              <Stack spacing={1.5} component="ul" sx={{ listStyle: "none", p: 0, m: 0 }}>
                {items.map((item) => (
                  <Stack
                    key={item.id}
                    component="li"
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    sx={{
                      py: 1,
                      borderBottom: "1px solid",
                      borderColor: "divider",
                      justifyContent: "space-between",
                      alignItems: { xs: "stretch", sm: "center" },
                    }}
                  >
                    <Box>
                      <Typography>{item.email}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {new Date(item.created_at).toLocaleString("ru-RU")}
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      onClick={() => setPendingRemoval(item)}
                      aria-label={`Отписать ${item.email}`}
                    >
                      Отписать
                    </Button>
                  </Stack>
                ))}
              </Stack>
            ) : null}

            {!listLoading && !listError ? (
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ mt: 2, justifyContent: "space-between", alignItems: { xs: "stretch", sm: "center" } }}
              >
                <Typography variant="body2">{summary}</Typography>
                <Pagination
                  count={pageCount}
                  page={Math.min(page, pageCount)}
                  onChange={(_event, value) => setPage(value)}
                  disabled={total === 0}
                  siblingCount={1}
                />
              </Stack>
            ) : null}
          </CardContent>
        </Card>
      </Stack>

      <Dialog
        open={Boolean(pendingRemoval)}
        onClose={() => {
          if (!removing) setPendingRemoval(null);
        }}
        aria-labelledby="unsubscribe-title"
      >
        <DialogTitle id="unsubscribe-title">
          Отписать {pendingRemoval?.email}?
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Подписчик исчезнет из списка. Позже его можно добавить снова.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendingRemoval(null)} disabled={removing}>
            Отмена
          </Button>
          <Button onClick={() => void confirmRemoval()} disabled={removing} variant="contained">
            {removing ? "Отписываем…" : "Отписать"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
