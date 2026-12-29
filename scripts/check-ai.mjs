import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile, mkdir } from "node:fs/promises";

const { chromium } = createRequire(import.meta.url)("playwright");
const args = process.argv.slice(2);
const local = args.find((v) => v.startsWith("http:"));
if (local) assert.equal(new URL(local).hostname, "127.0.0.1");
const base = local ?? new URL("../outputs/lanthanide-3d-lab.html", import.meta.url).href;
const live = args.includes("--live"),
  chat = args.includes("--tutor");
const shots = args.includes("--screenshots");
if (shots) await mkdir("work/screens", { recursive: true });

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL, headless: true });
const problems = [];
try {
  for (const width of [1360, 820, 390, 320]) {
    const page = await browser.newPage({
      offline: !local,
      viewport: { width, height: width > 600 ? 1040 : 860 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(16000);
    page.on("pageerror", (err) => problems.push(err.message));
    page.on("console", (event) => {
      if (["error", "warning"].includes(event.type()))
        problems.push(event.type() + " " + event.text().slice(0, 280));
    });
    page.on("request", (request) => {
      if (
        /^https?:/.test(request.url()) &&
        (!local || new URL(request.url()).origin !== new URL(base).origin)
      ) {
        problems.push("unexpected network request " + request.url().slice(0, 160));
      }
    });
    const lab = page.locator(".ai-lab");
    const button = (name) => lab.getByRole("button", { name, exact: true });
    async function snapshot(name, locator = page) {
      if (shots) await locator.screenshot({ path: "work/screens/" + name + "-" + width + ".png" });
    }
    async function download(label) {
      const wait = page.waitForEvent("download");
      await lab.getByRole("link", { name: label }).click();
      const file = await wait;
      return readFile(await file.path(), "utf8");
    }
    async function full(engine, count) {
      const response = page.waitForResponse((r) => r.url().endsWith("/calculate"), { timeout: 180000 });
      await lab.locator(".ai-run button").click();
      const r = await response;
      assert.equal(r.status(), 200);
      const body = await r.json();
      assert.equal(body.engine, engine);
      assert.equal(body.forces.length, count);
      await lab.locator(".ai-live").waitFor();
      assert.ok((await lab.locator(".ai-live").innerText()).includes(body.delta.toFixed(4)));
      const json = JSON.parse(await download(/导出结构、能量/));
      assert.equal(json.positionsAngstrom.length, count);
      assert.equal(json.result.delta, body.delta);
      if (engine === "orbmol") {
        await button("在三维结构中查看受力 ↑").click();
        assert.ok((await lab.locator(".ai-vectors line").count()) > 0);
        await snapshot("forces-" + body.ion, lab.locator("figure"));
        await button("隐藏原子力").click();
        assert.equal(await lab.locator(".ai-vectors").count(), 0);
        await button("显示原子力").click();
        if (!(await button("能量曲线").isDisabled())) await button("能量曲线").click();
      } else {
        assert.equal(await lab.locator(".ai-vectors").count(), 0);
      }
      console.log(engine, body.system, body.ion, body.delta, "eV", body.ms, "ms");
    }
    await page.goto(base + "#ai");
    await lab.locator("#ai-ion").waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(
      () => document.querySelector("#ai").getAttribute("aria-current") === "location",
    );
    if (live) await lab.locator(".ai-run").waitFor();
    else assert.equal(await lab.locator(".ai-run").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await snapshot("start");
    await snapshot("aqua", lab);
    await button("全原子结构").click();
    const graphic = lab.locator(".ai-sites");
    await graphic.press("ArrowRight");
    await graphic.press("Home");
    await snapshot("water", lab.locator("figure"));
    await button("能量曲线").click();
    const readings = lab.locator("figure .readings");
    const original = await readings.innerText();
    await lab.locator("#ai-distance").press("ArrowRight");
    assert.notEqual(await readings.innerText(), original);
    await lab.locator("#ai-distance").press("ArrowLeft");
    assert.equal(await readings.innerText(), original);
    if (width === 1360) {
      assert.match(await download("结构 XYZ"), /^28\ncharge=3 multiplicity=8/);
      assert.equal((await download("扫描 CSV")).split(/\r?\n/).length, 102);
      if (live) await full("orbmol", 28);
    }
    await button("氮化物晶体").click();
    assert.equal(await lab.locator(".ai-live").count(), 0);
    await snapshot("crystal", lab);
    if (width === 1360) {
      assert.match(await download("结构 XYZ"), /^8\nLattice=.*pbc="T T T"/);
      if (live) await full("chgnet", 8);
    }
    await lab.locator("#ai-engine").selectOption("mace");
    if (live && width === 1360) await full("mace", 8);
    await lab.locator("#ai-ion").selectOption("6");
    assert.equal(await lab.locator(".ai-live").count(), 0);
    await button("全原子结构").click();
    await snapshot("lattice", lab.locator("figure"));
    await page.locator("#lab").click();
    if (live && width === 1360) {
      const coordinates = page.locator(".geo details").filter({ hasText: "用自己的笛卡尔坐标" });
      await coordinates.locator("summary").click();
      await coordinates.getByRole("button", { name: /补氢并运行 OrbMol/ }).click();
      const water = coordinates.locator(".ai-shell");
      await water.locator(".readings").waitFor({ timeout: 150000 });
      assert.match(await water.innerText(), /19/);
      await snapshot("custom", water);
      await coordinates.locator("textarea").fill("Gd 0 0 0\nN 2.4 0 0\nO 0 2.4 0");
      assert.equal(await coordinates.locator(".ai-shell").count(), 0);
      await coordinates.getByRole("button", { name: "重填教学示例" }).click();
      await coordinates.locator("summary").click();
    }
    await page.locator("#prism-height").press("ArrowLeft");
    await page.locator(".ai-transfer").click();
    await lab.getByText(/已带入/).waitFor();
    assert.equal(await lab.locator(".ai-plot").count(), 0);
    await button("全原子结构").click();
    if (live && width === 1360) await full("orbmol", 28);
    await button("恢复参考构型并显示扫描").click();
    await lab.locator(".ai-plot").waitFor();
    await lab.locator("#ai-coordination").selectOption("aqua8");
    assert.equal(await lab.locator("#ai-ion").inputValue(), "6");
    if (width === 1360 && chat) {
      const tutor = lab.locator(".ai-tutor");
      await tutor.locator("summary").click();
      await tutor.getByRole("button", { name: "生成讲解" }).click();
      await tutor.locator(".ai-answer").waitFor({ timeout: 120000 });
      assert.ok((await tutor.locator(".ai-answer").innerText()).trim().length > 5);
      await snapshot("tutor", tutor);
      await lab.locator("#ai-distance").press("ArrowRight");
      assert.equal(await tutor.locator(".ai-answer").count(), 0);
    }
    await page.locator("#structure").click();
    const exafs = page.locator(".signal-ai:visible");
    await exafs.locator("summary").click();
    await page.getByRole("button", { name: "让两条曲线重合" }).click();
    assert.match(await exafs.innerText(), /7\.20/);
    await snapshot("exafs", exafs);
    await page.locator("#lifetimes").click();
    const shape = page.locator(".signal-ai:visible");
    assert.match(await shape.innerText(), /更像单指数/);
    const mode = page.getByRole("combobox", { name: "时间分辨发光数据" });
    await mode.selectOption("mixed");
    assert.match(await shape.innerText(), /更像双组分/);
    await mode.selectOption("custom");
    await page.locator(".study:visible textarea:visible").first().fill("0 16\n1 4\n2 1");
    await shape.locator("summary").click();
    assert.match(await shape.innerText(), /至少 13/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.locator("#ai").click();
    assert.equal(await page.locator("#ai-coordination").inputValue(), "aqua8");
    assert.equal(await page.locator("#ai-ion").inputValue(), "6");
    await page.close();
    console.log(width, "px UI passed");
  }
  assert.deepEqual(problems, []);
} finally {
  await browser.close();
}
