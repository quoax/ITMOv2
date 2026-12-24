import { delay, http, HttpResponse } from "msw";
import { anna } from "./data";

export const handlers = [
  http.get("/api/v1/subscribers", () => {
    return HttpResponse.json({ items: [anna], total: 1 });
  }),
  http.post("/api/subscribe", async ({ request }) => {
    const body = (await request.json()) as { name?: string };
    if (!body.name || !body.name.trim()) {
      return HttpResponse.json({ error: "empty name" }, { status: 400 });
    }
    return HttpResponse.json({ subscribed: true });
  }),
  http.post("/api/unsubscribe", () => {
    return HttpResponse.json({ unsubscribed: true });
  }),
];

export function emptyListHandler() {
  return http.get("/api/v1/subscribers", () => {
    return HttpResponse.json({ items: [], total: 0 });
  });
}

export function delayedListHandler() {
  return http.get("/api/v1/subscribers", async () => {
    await delay(250);
    return HttpResponse.json({ items: [anna], total: 1 });
  });
}

export function listErrorHandler() {
  return http.get("/api/v1/subscribers", () => {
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
  });
}
