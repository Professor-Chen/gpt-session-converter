import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

class FakeClassList {
  constructor() {
    this.items = new Set();
  }

  add(name) {
    this.items.add(name);
  }

  remove(name) {
    this.items.delete(name);
  }

  toggle(name, force) {
    if (force) {
      this.add(name);
      return true;
    }
    this.remove(name);
    return false;
  }
}

class FakeElement {
  constructor(selector, dataset = {}) {
    this.selector = selector;
    this.dataset = dataset;
    this.listeners = new Map();
    this.attributes = new Map();
    this.classList = new FakeClassList();
    this.style = {};
    this.value = "";
    this.textContent = "";
    this.innerHTML = "";
    this.disabled = false;
    this.hidden = false;
  }

  addEventListener(type, listener) {
    this.listeners.set(type, listener);
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  select() {}

  async dispatch(type, event = {}) {
    const listener = this.listeners.get(type);
    if (!listener) {
      return;
    }
    await listener({
      target: this,
      ...event,
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

async function loadApp() {
  const html = await readFile(new URL("../docs/index.html", import.meta.url), "utf8");
  const script = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/)?.[1];
  assert.ok(script, "expected inline app script");

  const formatButtons = Array.from(html.matchAll(/data-format="([^"]+)"/g), ([, format]) => (
    new FakeElement(`[data-format="${format}"]`, { format })
  ));
  const elements = new Map();

  const getElement = (selector) => {
    if (!elements.has(selector)) {
      elements.set(selector, new FakeElement(selector));
    }
    return elements.get(selector);
  };

  const document = {
    body: { append() {} },
    createElement: () => new FakeElement("created"),
    execCommand: () => true,
    querySelector: (selector) => getElement(selector),
    querySelectorAll: (selector) => selector === "[data-format]" ? formatButtons : [],
  };

  const context = vm.createContext({
    Blob,
    Date,
    JSON,
    Map,
    Math,
    Number,
    Object,
    Promise,
    Set,
    String,
    TextDecoder,
    TextEncoder,
    URL,
    Uint8Array,
    WeakSet,
    atob: (value) => Buffer.from(value, "base64").toString("binary"),
    btoa: (value) => Buffer.from(value, "binary").toString("base64"),
    console,
    document,
    globalThis: {
      crypto: {
        getRandomValues(bytes) {
          bytes.fill(7);
          return bytes;
        },
        randomUUID() {
          return "00000000-0000-4000-8000-000000000000";
        },
      },
    },
    navigator: {
      clipboard: {
        writeText: async () => {},
      },
    },
    setTimeout,
  });

  vm.runInContext(script, context);
  return { elements, formatButtons };
}

test("二验json修正 replaces refresh JSON access_token with the pasted session token", async () => {
  const { elements, formatButtons } = await loadApp();
  const repairButton = formatButtons.find((button) => button.dataset.format === "second-verify");
  assert.ok(repairButton, "expected a 二验json修正 format button");

  const session = {
    user: { email: "mark@example.com" },
    account: { id: "acct_123", planType: "plus" },
    accessToken: "session-access-token-new",
    sessionToken: "session-token-kept-in-session-only",
    expires: "2026-08-06T14:29:36.155Z",
  };
  const refreshJson = {
    type: "codex",
    email: "mark@example.com",
    account_id: "acct_123",
    access_token: "old-access-token",
    refresh_token: "rt_keep_this_value",
    nested: { keep: true },
  };

  await repairButton.dispatch("click");

  const sessionInput = elements.get("#session-input");
  sessionInput.value = JSON.stringify(session);
  await sessionInput.dispatch("input");

  const repairFileInput = elements.get("#repair-file-input");
  await repairFileInput.dispatch("change", {
    target: {
      files: [{
        name: "mark@example.com.json",
        async text() {
          return JSON.stringify(refreshJson);
        },
      }],
      value: "",
    },
  });

  const output = JSON.parse(elements.get("#output").value);
  assert.equal(output.access_token, "session-access-token-new");
  assert.equal(output.refresh_token, "rt_keep_this_value");
  assert.deepEqual(output.nested, { keep: true });
});
