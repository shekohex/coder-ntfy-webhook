import { expect, test, beforeAll, afterAll, mock } from "bun:test";
import { server } from "../src/index";

const BASE_URL = `http://localhost:${server.port}`;

test("server receives coder webhook and posts to ntfy", async () => {
  // Mock global fetch to capture Ntfy request
  const originalFetch = global.fetch;
  const mockFetch = mock(() => Promise.resolve(new Response("OK")));
  global.fetch = mockFetch as any;

  const payload = {
    msg_id: "test",
    title: "Test",
    body: "Body",
    payload: { notification_name: "Test" }
  };

  const res = await originalFetch(BASE_URL, {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json" }
  });

  expect(res.status).toBe(200);
  expect(mockFetch).toHaveBeenCalled();
  
  // Restore
  global.fetch = originalFetch;
});

afterAll(() => {
  server.stop();
});
