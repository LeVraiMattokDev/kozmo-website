import test from "node:test";
import assert from "node:assert/strict";
import {
  ApiError,
  DemoAdapter,
  HttpAdapter,
  decodeEventStream,
  validateBackendUrl,
} from "../packages/api-client/src/index";
import type { StreamEvent } from "../packages/types/src/index";

const encoder = new TextEncoder();
function bytes(parts: string[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      for (const part of parts) controller.enqueue(encoder.encode(part));
      controller.close();
    },
  });
}
async function collect(
  events: AsyncGenerator<StreamEvent>,
): Promise<StreamEvent[]> {
  const result: StreamEvent[] = [];
  for await (const event of events) result.push(event);
  return result;
}

test("backend URL validation requires HTTPS outside exact loopback hosts", () => {
  assert.equal(
    validateBackendUrl(" https://core.example.com/api/ "),
    "https://core.example.com/api",
  );
  for (const url of [
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://[::1]:8080",
  ])
    assert.equal(validateBackendUrl(url), url);
  for (const url of [
    "http://192.168.1.3",
    "http://localhost.evil.example",
    "ftp://localhost",
    "https://user:secret@host",
    "https://host?token=secret",
    "https://host/#x",
    "not-a-url",
  ]) {
    assert.throws(() => validateBackendUrl(url), ApiError, url);
  }
});

test("subscription metadata distinguishes unknown sign-in and rejects malformed states", async () => {
  const connection = {
    id: "gemini",
    name: "Gemini CLI",
    installed: true,
    authentication: "unknown",
    loginCommand: "gemini",
    installUrl: "https://geminicli.com/",
    docsUrl: "https://geminicli.com/docs/",
  };
  for (const value of [
    null,
    [{ ...connection, installed: "yes" }],
    [{ ...connection, authentication: "ready" }],
  ]) {
    const client = new HttpAdapter({
      baseUrl: "https://core.example.com",
      fetch: async () => Response.json(value),
    });
    await assert.rejects(client.listSubscriptions(), /invalid subscription/);
  }
  const client = new HttpAdapter({
    baseUrl: "https://core.example.com",
    fetch: async () => Response.json([connection]),
  });
  assert.equal((await client.listSubscriptions())[0].authentication, "unknown");
});

test("HTTP status validates API compatibility and never accepts a server demo mode", async () => {
  const client = new HttpAdapter({
    baseUrl: "https://core.example.com",
    fetch: async () =>
      Response.json({
        name: "Core",
        version: "0.1.0",
        apiVersion: 1,
        capabilities: [],
        mode: "demo",
      }),
  });
  assert.equal((await client.status()).mode, "remote");
  const incompatible = new HttpAdapter({
    baseUrl: "https://core.example.com",
    fetch: async () =>
      Response.json({
        name: "Core",
        version: "2",
        apiVersion: 2,
        capabilities: [],
      }),
  });
  await assert.rejects(incompatible.status(), { code: "INCOMPATIBLE_VERSION" });
  const malformed = new HttpAdapter({
    baseUrl: "https://core.example.com",
    fetch: async () => Response.json({ healthy: true }),
  });
  await assert.rejects(malformed.status(), { code: "INVALID_RESPONSE" });
});

test("authentication is request-scoped, redirects are refused and disconnect clears the bearer token", async () => {
  const requests: RequestInit[] = [];
  const client = new HttpAdapter({
    baseUrl: "https://core.example.com",
    token: "private-token",
    fetch: async (_url, init) => {
      requests.push(init!);
      return Response.json([]);
    },
  });
  await client.list("agents");
  assert.equal(
    new Headers(requests[0].headers).get("authorization"),
    "Bearer private-token",
  );
  assert.equal(requests[0].credentials, "omit");
  assert.equal(requests[0].redirect, "error");
  client.disconnect();
  await client.list("agents");
  assert.equal(new Headers(requests[1].headers).get("authorization"), null);
});

test("server failures have actionable errors and do not expose response bodies", async () => {
  const client = new HttpAdapter({
    baseUrl: "https://core.example.com",
    fetch: async () => new Response("secret internal details", { status: 401 }),
  });
  await assert.rejects(
    client.status(),
    (error: unknown) =>
      error instanceof ApiError &&
      error.code === "HTTP_401" &&
      !error.message.includes("secret internal"),
  );
});

test("SSE parser handles chunk boundaries, CRLF, comments and multiline JSON", async () => {
  const events = await collect(
    decodeEventStream(
      bytes([
        ': heartbeat\r\ndata: {"type":"del',
        'ta",\r\ndata: "text":"hello"}\r\n\r\ndata: {"type":"done","messageId":"1"}\n\n',
      ]),
      "sse",
    ),
  );
  assert.deepEqual(events, [
    { type: "delta", text: "hello" },
    { type: "done", messageId: "1" },
  ]);
});

test("stream parser preserves split UTF-8 code points and final unterminated NDJSON", async () => {
  const raw = encoder.encode(
    '{"type":"delta","text":"café ✨"}\n{"type":"done","messageId":"m"}',
  );
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const byte of raw) controller.enqueue(new Uint8Array([byte]));
      controller.close();
    },
  });
  assert.deepEqual(await collect(decodeEventStream(stream, "ndjson")), [
    { type: "delta", text: "café ✨" },
    { type: "done", messageId: "m" },
  ]);
});

test("malformed stream events fail instead of being rendered as successful responses", async () => {
  await assert.rejects(
    collect(
      decodeEventStream(bytes(['{"type":"delta","text":42}\n']), "ndjson"),
    ),
    { code: "INVALID_STREAM" },
  );
  await assert.rejects(
    collect(decodeEventStream(bytes(["not JSON\n"]), "ndjson")),
    { code: "INVALID_STREAM" },
  );
});

test("HTTP stream rejects a premature close", async () => {
  const client = new HttpAdapter({
    baseUrl: "https://core.example.com",
    fetch: async () =>
      new Response(bytes(['{"type":"delta","text":"partial"}\n']), {
        headers: { "content-type": "application/x-ndjson" },
      }),
  });
  await assert.rejects(
    collect(
      client.streamMessage({
        conversationId: "c",
        content: "hello",
        agentId: "a",
        model: "m",
      }),
    ),
    { code: "INTERRUPTED_STREAM" },
  );
});

test("cancelled streams stop and release their reader", async () => {
  const controller = new AbortController();
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    cancel() {
      cancelled = true;
    },
  });
  const pending = collect(
    decodeEventStream(stream, "ndjson", controller.signal),
  );
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(cancelled, true);
  assert.equal(stream.locked, false);
});

test("demo persists only local data and cannot configure or store provider keys", async () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  const demo = new DemoAdapter({ storage, delayMs: 0 });
  const agent = (await demo.list("agents"))[0];
  agent.name = "My assistant";
  await demo.save("agents", agent);
  assert.equal(
    (await new DemoAdapter({ storage }).list("agents"))[0].name,
    "My assistant",
  );
  await assert.rejects(
    demo.configureProvider("openai", {
      kind: "openai",
      apiKey: "do-not-store-this",
    }),
    { code: "DEMO_ONLY" },
  );
  assert.equal(
    [...values.values()].join("").includes("do-not-store-this"),
    false,
  );
  assert.equal((await demo.status()).mode, "demo");
});

test("demo stream persists both messages and supports regeneration without duplicate user messages", async () => {
  const demo = new DemoAdapter({ delayMs: 0 });
  const conversation = await demo.createConversation({
    title: "Test",
    agentId: "kozmo",
    model: "Demo model",
  });
  const input = {
    conversationId: conversation.id,
    content: "Hello",
    agentId: "kozmo",
    model: "Demo model",
  };
  const events = await collect(demo.streamMessage(input));
  assert.equal(events.at(-1)?.type, "done");
  let saved = (await demo.list("conversations")).find(
    (c) => c.id === conversation.id,
  )!;
  assert.deepEqual(
    saved.messages.map((m) => m.role),
    ["user", "assistant"],
  );
  assert.match(saved.messages[1].content, /Demo response/);
  await collect(demo.streamMessage({ ...input, regenerate: true }));
  saved = (await demo.list("conversations")).find(
    (c) => c.id === conversation.id,
  )!;
  assert.equal(saved.messages.length, 2);
});

test("demo tool approval waits for an explicit decision and executes nothing", async () => {
  const demo = new DemoAdapter({ delayMs: 0 });
  const conversation = await demo.createConversation({
    title: "Test",
    agentId: "ada",
    model: "Demo model",
  });
  const events: StreamEvent[] = [];
  for await (const event of demo.streamMessage({
    conversationId: conversation.id,
    content: "Use terminal",
    agentId: "ada",
    model: "Demo model",
  })) {
    events.push(event);
    if (event.type === "tool" && event.activity.status === "approval_required")
      await demo.approve(event.activity.approvalId!, false);
  }
  assert(
    events.some((e) => e.type === "tool" && e.activity.status === "failed"),
  );
  assert(events.some((e) => e.type === "delta"));
  const saved = (await demo.list("conversations")).find(
    (c) => c.id === conversation.id,
  )!;
  assert.match(saved.messages.at(-1)!.content, /Nothing was executed/);
});

test("malformed resource bodies fail before reaching the UI", async () => {
  const client = new HttpAdapter({
    baseUrl: "https://core.example.com",
    fetch: async () => Response.json([{ id: "a" }]),
  });
  await assert.rejects(client.list("agents"), { code: "INVALID_RESPONSE" });
});

test("corrupt stored demo shapes fall back to a complete seed", async () => {
  const saved = Object.fromEntries(
    [
      "agents",
      "conversations",
      "projects",
      "automations",
      "memory",
      "tools",
      "providers",
      "files",
    ].map((key) => [key, [{ id: "broken" }]]),
  );
  const demo = new DemoAdapter({
    storage: { getItem: () => JSON.stringify(saved), setItem: () => undefined },
  });
  assert.equal((await demo.list("agents"))[0].name, "Kozmo");
});

test("aborting a pending demo approval cancels the message and expires the approval", async () => {
  const demo = new DemoAdapter({ delayMs: 0 });
  const controller = new AbortController();
  const conversation = await demo.createConversation({
    title: "Approval cancellation",
    agentId: "ada",
    model: "demo",
  });
  let approvalId = "";
  const run = async () => {
    for await (const event of demo.streamMessage(
      {
        conversationId: conversation.id,
        content: "Use terminal",
        agentId: "ada",
        model: "demo",
      },
      controller.signal,
    )) {
      if (
        event.type === "tool" &&
        event.activity.status === "approval_required"
      ) {
        approvalId = event.activity.approvalId!;
        controller.abort();
      }
    }
  };
  await assert.rejects(run(), { name: "AbortError" });
  const saved = (await demo.list("conversations")).find(
    (c) => c.id === conversation.id,
  )!;
  assert.equal(saved.messages.at(-1)!.status, "cancelled");
  await assert.rejects(demo.approve(approvalId, true), {
    code: "APPROVAL_EXPIRED",
  });
});

test("an unresponsive Core request produces a timeout error", async () => {
  const fetcher: typeof fetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      init!.signal!.addEventListener(
        "abort",
        () => reject(init!.signal!.reason),
        { once: true },
      );
    });
  const client = new HttpAdapter({
    baseUrl: "https://core.example.com",
    timeoutMs: 5,
    fetch: fetcher,
  });
  // Keep the test process alive because AbortSignal.timeout uses an unreferenced timer in Node.
  const keepAlive = setTimeout(() => undefined, 50);
  try {
    await assert.rejects(client.status(), { code: "TIMEOUT" });
  } finally {
    clearTimeout(keepAlive);
  }
});

test("demo schema migration preserves saved agents when tasks are added", async () => {
  let saved = "";
  const storage = {
    getItem: () => saved || null,
    setItem: (_key: string, value: string) => {
      saved = value;
    },
  };
  const original = new DemoAdapter({ storage });
  const agent = (await original.list("agents"))[0];
  await original.save("agents", { ...agent, name: "My saved agent" });
  const legacy = JSON.parse(saved);
  delete legacy.tasks;
  saved = JSON.stringify(legacy);
  const migrated = new DemoAdapter({ storage });
  assert.equal((await migrated.list("agents"))[0].name, "My saved agent");
  assert.deepEqual(await migrated.list("tasks"), []);
});

test("task adapter validates events and reconnects from a terminal snapshot", async () => {
  const task = {
    id: "t1",
    agentId: "kozmo",
    prompt: "test",
    model: "fixture/default",
    status: "completed",
    output: "saved result",
    createdAt: "2026-11-11",
    updatedAt: "2026-11-11",
    children: [],
  };
  const client = new HttpAdapter({
    baseUrl: "https://core.example.com",
    fetch: async () =>
      new Response(
        bytes([`data: ${JSON.stringify({ type: "task", task })}\n\n`]),
        { headers: { "Content-Type": "text/event-stream" } },
      ),
  });
  const received = [];
  for await (const event of client.watchTask("t1")) received.push(event);
  assert.deepEqual(received, [{ type: "task", task }]);
  const invalid = new HttpAdapter({
    baseUrl: "https://core.example.com",
    fetch: async () =>
      new Response(bytes(['data: {"type":"task","task":{"id":"t"}}\n\n']), {
        headers: { "Content-Type": "text/event-stream" },
      }),
  });
  await assert.rejects(async () => {
    for await (const event of invalid.watchTask("t")) void event;
  }, /unsupported stream event/);
});

test("task adapter reports interrupted connections while preserving the server run", async () => {
  const client = new HttpAdapter({
    baseUrl: "https://core.example.com",
    fetch: async () =>
      new Response(bytes(['data: {"type":"delta","text":"partial"}\n\n']), {
        headers: { "Content-Type": "text/event-stream" },
      }),
  });
  await assert.rejects(async () => {
    for await (const event of client.watchTask("t")) void event;
  }, /run continues on Core/);
});

test("reloading a saved demo keeps the conversation and cancels an interrupted reply", async () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  const original = new DemoAdapter({ storage, delayMs: 0 });
  const conversation = (await original.list("conversations"))[0];
  const stream = original.streamMessage({
    conversationId: conversation.id,
    agentId: conversation.agentId,
    content: "Keep this message after a reload",
    model: "demo",
  });
  await stream.next();
  const reloaded = new DemoAdapter({ storage });
  const restored = (await reloaded.list("conversations")).find(
    (c) => c.id === conversation.id,
  )!;
  assert.equal(
    restored.messages.at(-2)?.content,
    "Keep this message after a reload",
  );
  assert.equal(restored.messages.at(-1)?.status, "cancelled");
  assert.ok(
    !restored.messages.some((message) => message.status === "streaming"),
  );
  await stream.return(undefined);
});
