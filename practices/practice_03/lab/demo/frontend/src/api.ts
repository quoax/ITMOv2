export type Subscriber = {
  id: string;
  email: string;
  created_at: string;
};

export type SubscriberList = {
  items: Subscriber[];
  total: number;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function readErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const error = (payload as { error?: unknown }).error;
  if (typeof error === "string" && error.trim()) {
    if (error === "empty name") return "Введите имя подписчика. Поле не может быть пустым.";
    return error;
  }
  if (error && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function fetchSubscribers(
  offset: number,
  limit: number,
  sort: "asc" | "desc",
  signal?: AbortSignal,
): Promise<SubscriberList> {
  const query = new URLSearchParams({
    offset: String(offset),
    limit: String(limit),
    sort,
  });
  const response = await fetch(`/api/v1/subscribers?${query.toString()}`, { signal });
  const payload = await parseJson(response);
  if (!response.ok) {
    throw new ApiError(
      readErrorMessage(payload, "Не удалось загрузить список подписчиков."),
      response.status,
    );
  }
  const data = payload as SubscriberList;
  return {
    items: Array.isArray(data?.items) ? data.items : [],
    total: typeof data?.total === "number" ? data.total : 0,
  };
}

export async function subscribe(name: string): Promise<void> {
  const response = await fetch("/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  const payload = await parseJson(response);
  if (!response.ok) {
    throw new ApiError(
      readErrorMessage(payload, "Не удалось добавить подписчика."),
      response.status,
    );
  }
}

export async function unsubscribe(name: string): Promise<void> {
  const response = await fetch("/api/unsubscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  const payload = await parseJson(response);
  if (!response.ok) {
    throw new ApiError(
      readErrorMessage(payload, "Не удалось отписать пользователя."),
      response.status,
    );
  }
}
