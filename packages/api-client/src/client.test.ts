import { expect, test, vi } from "vitest";
import { createClient } from "./client";

test("client issues typed GET and parses JSON", async () => {
  const fetchImpl = vi.fn(async () =>
    new Response(JSON.stringify({ status: "ok" }), { status: 200 }));
  const client = createClient({ baseUrl: "http://x", fetchImpl: fetchImpl as unknown as typeof fetch });
  const { data, error } = await client.GET("/health");
  // openapi-fetch 0.17 delegates with a Request object; assert its URL instead
  // of the bare string the brief assumed.
  expect(fetchImpl).toHaveBeenCalledWith(
    expect.objectContaining({ url: "http://x/health" }),
    undefined,
  );
  expect(data).toEqual({ status: "ok" });
  expect(error).toBeUndefined();
});

test("client surfaces non-2xx as error", async () => {
  const fetchImpl = vi.fn(async () =>
    new Response(JSON.stringify({ detail: "nope" }), { status: 404 }));
  const client = createClient({ baseUrl: "http://x", fetchImpl: fetchImpl as unknown as typeof fetch });
  const { data, error } = await client.GET("/health");
  expect(data).toBeUndefined();
  expect(error).toBeDefined();
});
