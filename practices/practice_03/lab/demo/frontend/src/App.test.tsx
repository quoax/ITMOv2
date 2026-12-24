import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import App from "./App";
import { anna, boris } from "./mocks/data";
import {
  delayedListHandler,
  emptyListHandler,
  listErrorHandler,
} from "./mocks/handlers";
import { server } from "./mocks/server";
import { renderApp } from "./test-utils";

describe("Notify Mini UI", () => {
  it("shows the form labels and the loaded subscriber", async () => {
    renderApp(<App />);

    expect(screen.getByRole("heading", { name: "Notify Mini" })).toBeInTheDocument();
    expect(screen.getByLabelText("Имя подписчика")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Подписать" })).toBeInTheDocument();
    expect(await screen.findByText("Анна")).toBeInTheDocument();
  });

  it("lets the user type a name into the field", async () => {
    const user = userEvent.setup();
    renderApp(<App />);

    const field = screen.getByLabelText("Имя подписчика");
    await user.type(field, "Борис");
    expect(field).toHaveValue("Борис");
  });

  it("shows a validation error for an empty name and does not call the API", async () => {
    const user = userEvent.setup();
    let subscribeCalls = 0;
    server.use(
      http.post("/api/subscribe", () => {
        subscribeCalls += 1;
        return HttpResponse.json({ subscribed: true });
      }),
    );

    renderApp(<App />);
    await screen.findByText("Анна");
    await user.click(screen.getByRole("button", { name: "Подписать" }));

    expect(
      await screen.findByText("Введите имя подписчика. Поле не может быть пустым."),
    ).toBeInTheDocument();
    expect(subscribeCalls).toBe(0);
  });

  it("shows a validation error for a too long name", async () => {
    const user = userEvent.setup();
    renderApp(<App />);
    await screen.findByText("Анна");

    await user.type(screen.getByLabelText("Имя подписчика"), "я".repeat(121));
    await user.click(screen.getByRole("button", { name: "Подписать" }));

    expect(
      await screen.findByText("Имя слишком длинное. Сократите его до 120 символов."),
    ).toBeInTheDocument();
  });

  it("shows the empty state when the server returns no subscribers", async () => {
    server.use(emptyListHandler());
    renderApp(<App />);

    expect(
      await screen.findByText("Подписчиков пока нет. Добавьте первое имя в форме выше."),
    ).toBeInTheDocument();
  });

  it("shows a loading indicator while the list request is in flight", async () => {
    server.use(delayedListHandler());
    renderApp(<App />);

    expect(screen.getByRole("status")).toHaveTextContent("Загружаем список подписчиков…");
    expect(await screen.findByText("Анна")).toBeInTheDocument();
  });

  it("shows a list error and retries the request", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get("/api/v1/subscribers", () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(
            {
              error: {
                code: "INTERNAL_ERROR",
                message: "unexpected server error",
                details: {},
              },
            },
            { status: 500 },
          );
        }
        return HttpResponse.json({ items: [anna], total: 1 });
      }),
    );

    renderApp(<App />);
    expect(await screen.findByText("unexpected server error")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Повторить" }));
    expect(await screen.findByText("Анна")).toBeInTheDocument();
  });

  it("shows a subscribe error and lets the user correct the form", async () => {
    const user = userEvent.setup();
    server.use(
      http.post("/api/subscribe", () => {
        return HttpResponse.json({ error: "empty name" }, { status: 400 });
      }),
    );

    renderApp(<App />);
    await screen.findByText("Анна");
    await user.type(screen.getByLabelText("Имя подписчика"), "Анна");
    await user.click(screen.getByRole("button", { name: "Подписать" }));

    expect(
      await screen.findByText("Введите имя подписчика. Поле не может быть пустым."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Исправить" }));
    expect(
      screen.queryByText("Введите имя подписчика. Поле не может быть пустым."),
    ).not.toBeInTheDocument();
  });

  it("does not send a second subscribe request while the first is waiting", async () => {
    const user = userEvent.setup();
    let subscribeCalls = 0;
    server.use(
      http.post("/api/subscribe", async () => {
        subscribeCalls += 1;
        await delay(300);
        return HttpResponse.json({ subscribed: true });
      }),
    );

    renderApp(<App />);
    await screen.findByText("Анна");
    await user.type(screen.getByLabelText("Имя подписчика"), "Борис");

    const button = screen.getByRole("button", { name: "Подписать" });
    await user.click(button);
    fireEvent.click(screen.getByRole("button", { name: "Подписываем…" }));
    fireEvent.submit(screen.getByLabelText("Имя подписчика").closest("form")!);

    await waitFor(() => {
      expect(subscribeCalls).toBe(1);
    });
    expect(await screen.findByText("Подписчик Борис добавлен в список.")).toBeInTheDocument();
  });

  it("opens and closes the unsubscribe dialog", async () => {
    const user = userEvent.setup();
    renderApp(<App />);
    await screen.findByText("Анна");

    await user.click(screen.getByRole("button", { name: "Отписать Анна" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("Отписать Анна?");

    await user.click(screen.getByRole("button", { name: "Отмена" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("completes the main scenario from typing a name to seeing it in the list", async () => {
    const user = userEvent.setup();
    const store = [anna];

    server.use(
      http.get("/api/v1/subscribers", () => {
        return HttpResponse.json({ items: store, total: store.length });
      }),
      http.post("/api/subscribe", async ({ request }) => {
        const body = (await request.json()) as { name?: string };
        store.push({
          ...boris,
          email: String(body.name ?? "").trim(),
        });
        return HttpResponse.json({ subscribed: true });
      }),
    );

    renderApp(<App />);
    expect(await screen.findByText("Анна")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Имя подписчика"), "Борис");
    await user.click(screen.getByRole("button", { name: "Подписать" }));

    expect(await screen.findByText("Подписчик Борис добавлен в список.")).toBeInTheDocument();
    expect(await screen.findByText("Борис")).toBeInTheDocument();
  });

  it("shows a hard list failure without replacing it with an empty state", async () => {
    server.use(listErrorHandler());
    renderApp(<App />);
    expect(await screen.findByText("unexpected server error")).toBeInTheDocument();
    expect(
      screen.queryByText("Подписчиков пока нет. Добавьте первое имя в форме выше."),
    ).not.toBeInTheDocument();
  });
});
