import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { TASKS } from "../src/data/finder.ts";

const html = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const origin = "https://ttk.example/";
try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    await page.route(origin + "**", route => {
      assert.equal(route.request().url(), origin);
      return route.fulfill({ contentType: "text/html", body: html });
    });
    await page.clock.setFixedTime(new Date("2026-11-25T10:00:00Z"));
    await page.goto(origin);
    const get = selector => page.locator(selector);
    const act = name => get(`[data-action="${name}"]`);
    const radio = value => get(`input[type=radio][value="${value}"]`).check();
    const go = async view => {
      await page.evaluate(hash => { location.hash = hash; }, view);
      await get(`body[data-view="${view}"]`).waitFor();
    };
    const close = async () => {
      await page.keyboard.press("Escape");
      await get("#drawer").waitFor({ state: "hidden" });
    };
    const fits = async label => assert(await page.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth && (!document.querySelector("dialog[open]") ||
        document.querySelector("dialog").scrollWidth <= innerWidth)), label);
    await get(".hero [data-action=conversation]").click();
    assert.equal(await get(".conversation a[href^='tel:']").count(), 2);
    assert.equal(await get(".conversation input").count(), 0);
    await close();
    assert(await get(".hero [data-action=conversation]").evaluate(el => el === document.activeElement));
    for (const task of TASKS) {
      await radio(task.audience);
      await radio(task.id);
      assert.equal(await get(".result-intro p").innerText(), task.result);
      assert(await get(".match-panel .provider-card").count(), task.id);
      assert.equal(await get("[value=video][name=format]").isDisabled(), !task.videoOk);
      await fits(task.id);
    }
    await radio("video");
    await radio("eakas");
    await radio("eakas-haiglast");
    assert(await get('[name=format][value=all]').isChecked());
    await get(".result-intro button").first().click();
    assert.match(await get(".conversation blockquote").innerText(), /haiglast koju/);
    assert.match(await get(".conversation li").nth(1).innerText(), /kojumin/);
    await fits("conversation");
    const pdf = await page.pdf({ format: "A4" });
    assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length, 1);
    for (const id of ["koju", "asendaja", "nadal"]) {
      await get(`#drawer [data-value="${id}"]`).click();
      assert.equal(await get(".worksheet li").count(), 5);
      const sheet = await page.pdf({ format: "A4" });
      assert.equal(sheet.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length, 1);
      await get(".worksheet [data-action=conversation]").click();
    }
    await close();
    await radio("kohal");
    await get("#wizard-place").fill("Kärdla");
    await get('[data-action=finder-widen][data-value=place]').click();
    assert(await get('[value=eakas-haiglast]').isChecked());
    assert(await get('.provider-card').count());
    await radio("hooldaja");
    assert.equal(await get('[name=task]:checked').count(), 0);
    await radio("ei-tea");
    assert.equal(await get(".match-panel [data-action=add-product]").count(), 0);
    assert.equal(page.url(), origin);
    assert.deepEqual(await page.evaluate(() => [history.state, localStorage.length, sessionStorage.length, document.cookie]), [null, 0, 0, ""]);
    await act("finder-reset").click();
    assert(await get(".slot-list").evaluateAll(lists => lists.every(el => el.scrollWidth <= el.clientWidth + 1)));
    const slot = get('.next-person [data-action=book]').first();
    const slotId = await slot.getAttribute("data-value");
    await slot.click();
    await get('#booking-form [name=name]').fill("Mari Näide");
    await get('#booking-form [name=contact]').fill("+372 51234567");
    await get('#booking-form [type=submit]').click();
    await act("cancel-booking").waitFor();
    await close();
    assert(!(await get("body").innerText()).includes("Mari Näide"));
    await act("open-receipt").click();
    await act("cancel-booking").click();
    await act("cancel-booking").click();
    await close();
    assert.equal(await act("open-receipt").count(), 0);
    assert.equal(await slot.getAttribute("data-value"), slotId);
    await go("terapeudid");
    await get('[data-filter=language]').selectOption("vene");
    assert.equal(await get(".provider-card").count(), 4);
    await get('[data-filter=region]').selectOption("Tartumaa");
    const suggestion = get(".recovery-action").first();
    const promised = Number((await suggestion.getAttribute("aria-label")).match(/\((\d+)/)[1]);
    await fits("directory recovery");
    await suggestion.click();
    assert.equal(await get(".provider-card").count(), promised);
    assert(await get("#directory-list").evaluate(el => el === document.activeElement));
    await go("e-pood");
    await get(".shop-needs summary").click();
    for (const chip of await get(".shop-need").all()) {
      if (!await chip.isVisible()) await get(".shop-needs summary").click();
      await chip.click();
      assert(await get(".product").count(), await chip.innerText());
    }
    await get("#shop-search").fill("purki avada");
    assert.match(await get(".product-name").first().innerText(), /Purgiavaja/);
    await get("#shop-search").fill("kukkumine");
    assert.doesNotMatch(await get("#shop-results").innerText(), /lauamatt/);
    await get("#shop-search").fill("insult");
    assert.match(await get(".shop-empty").innerText(), /diagnoosi/);
    await act("shop-clear").click();
    await get("#shop-pdf").check();
    assert.equal(await get(".product").count(), 22);
    await act("shop-show-objects").click();
    assert.equal(await get(".product").count(), 48);
    await go("tehnoloogia");
    assert.equal(await get(".tech-prep").count(), 6);
    for (const summary of await get(".tech-prep summary").all()) await summary.press("Enter");
    assert.equal(await get(".tech-prep[open] dt").count(), 24);
    await fits("technology");
    await page.clock.setFixedTime(new Date("2027-01-01T10:00:00Z"));
    await go("koolituskalender");
    await get(".calendar-empty [data-action=calendar-course]").click();
    assert(await get("#calendar-detail [data-action=register]").isVisible());
    assert.deepEqual(errors, []);
    console.log(width, "passed", TASKS.length, "needs, print, privacy, booking recovery, directory, shop, home technology and calendar");
    await page.close();
  }
} finally {
  await browser.close();
}
