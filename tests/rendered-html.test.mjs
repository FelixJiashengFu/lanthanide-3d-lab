import assert from "node:assert/strict";
import test from "node:test";

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("renders development preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, developmentPreviewMeta);
  for (const id of ["lab", "structure", "magnetism", "lifetimes", "equilibria", "ai", "math", "elements", "atlas", "quiz"]) {
    assert.ok(html.includes('id="' + id + '"'), "Missing chapter " + id);
  }
  assert.match(html, /katex-mathml/);
  assert.match(html, /AI 反推壳层参数/);
  assert.match(html, /AI 检查衰减形状/);
  assert.doesNotMatch(html, /name="orbital-local"/);
  assert.doesNotMatch(html, /katex-error/);
});
