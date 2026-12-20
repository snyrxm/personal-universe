const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.REVIEW_BASE || "http://127.0.0.1:5186";

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  const problems = [];
  try {
    for (const mobile of [false, true]) {
      const page = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1280, height: 720 },
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: mobile ? "reduce" : "no-preference",
      });
      page.setDefaultTimeout(6500);
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("response", (response) => {
        if (response.status() >= 400 && response.url().startsWith(base))
          problems.push(response.url());
      });
      const button = (name) => page.getByRole("button", { name, exact: true });
      const activate = (name) =>
        mobile ? button(name).tap() : button(name).click();
      const scene = (view) =>
        page.locator(`[data-view="${view}"][aria-busy=false]`).waitFor();
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.locator(".boot-log").waitFor();
      assert(await button("Work").isHidden());
      await scene("desktop");
      assert.equal(
        await page.locator(".desktop-bio").textContent(),
        "student and c++ developer based in India",
      );
      await page.reload();
      assert.equal(
        await page.locator(".plane").getAttribute("data-power"),
        "on",
      );
      assert.equal(page.frames().length, 1);
      assert.equal(
        await page
          .getByRole("button", { name: /zoom in|zoom out|approach computer/i })
          .count(),
        0,
      );
      const glass = page.locator(".glass");
      const room = await glass.boundingBox();
      assert(room.width < page.viewportSize().width * 0.7);
      assert(room.height < page.viewportSize().height * 0.7);
      if (!mobile) {
        await page.keyboard.press("Tab");
        assert(
          await button("Work").evaluate((e) => e === document.activeElement),
        );
      }
      await glass.click();
      await scene("desktop");
      assert.deepEqual(await glass.boundingBox(), room);
      if (!mobile) await button("Work").press("Enter");
      else await activate("Work");
      await activate("Snowflake Simulator");
      const window = page.locator(".files");
      await window.waitFor();
      assert.equal(await window.locator("img").count(), 7);
      await activate("Monitor power");
      assert(await window.isHidden());
      assert(await page.locator(".desktop-bio").isHidden());
      assert.equal(
        await button("Monitor power").getAttribute("aria-pressed"),
        "false",
      );
      if (mobile) await activate("Monitor power");
      else await button("Monitor power").press("Space");
      assert(await window.isVisible());
      assert.equal(await page.locator(".boot-log").count(), 0);
      assert.deepEqual(await glass.boundingBox(), room);
      await activate("Expand");
      assert(await window.evaluate((e) => e.classList.contains("expanded")));
      await activate("Restore");
      assert(!(await window.evaluate((e) => e.classList.contains("expanded"))));
      await activate("Close Work");
      assert.equal(await window.count(), 0);
      assert(await button("CV").isDisabled());
      for (const name of ["About me", "Profiles", "Journal", "Contact"]) {
        await activate(name);
        if (name === "Profiles") {
          const urls = await page
            .locator(".profiles a[target=_blank]")
            .evaluateAll((links) => links.map((a) => a.href));
          assert.deepEqual(urls, [
            "https://www.linkedin.com/in/manas-shrivastava-411863331/",
            "https://codeforces.com/profile/snyrxm",
            "https://leetcode.com/u/snyrxm/",
            "https://linktr.ee/Manas.Shrivastava",
          ]);
        }
        if (name === "Contact") {
          assert.equal(
            await page.locator(".letter a").getAttribute("href"),
            "mailto:manasshrivastava06@gmail.com",
          );
          assert(await page.getByLabel("Subject").isVisible());
          assert.equal(
            await page.locator("form").evaluate((f) => f.checkValidity()),
            false,
          );
        }
        await activate("Close " + name);
      }
      await activate("Work");
      await activate("Snowflake Simulator");
      await activate("Music");
      const musicBox = await page.locator(".player").boundingBox();
      assert(
        musicBox.x >= room.x &&
          musicBox.y >= room.y &&
          musicBox.x + musicBox.width <= room.x + room.width &&
          musicBox.y + musicBox.height <= room.y + room.height,
      );
      assert.equal(await page.locator(".queue > button").count(), 7);
      assert.equal(await page.locator("iframe").count(), 0);
      await activate("Close playlist");
      await activate("Music");
      await activate("Aranjuez Robert Michaels");
      const player = page.locator(".player");
      const frame = player.locator("iframe");
      assert.equal(
        await frame.getAttribute("src"),
        "https://embed.music.apple.com/us/album/aranjuez/762069138?i=762069150",
      );
      const audio = await (await frame.elementHandle()).contentFrame();
      assert(audio);
      await activate("Minimize player");
      assert(await player.isHidden());
      await scene("desktop");
      if (mobile) await activate("Touch Grass");
      else await page.mouse.click(25, 120);
      await scene("outside");
      assert(await player.isHidden());
      await activate("Music");
      assert.equal(await (await frame.elementHandle()).contentFrame(), audio);
      await activate("Minimize player");
      await activate("Next view →");
      await page.locator(".current img[src$='ruins.jpg']").waitFor();
      assert.equal(
        await page.locator(".current img").getAttribute("src"),
        "/scenes/ruins.jpg",
      );
      await activate("Next view →");
      await page.locator(".current img[src$='garden.jpg']").waitFor();
      assert.equal(
        await page.locator(".current img").getAttribute("src"),
        "/scenes/garden.jpg",
      );
      await activate("Back to desktop");
      await scene("desktop");
      assert.deepEqual(await glass.boundingBox(), room);
      assert(await player.isHidden());
      await activate("Music");
      assert.equal(await (await frame.elementHandle()).contentFrame(), audio);
      await activate("Stop music");
      assert.equal(await page.locator("iframe").count(), 0);
      await activate("Close playlist");
      await window.waitFor();
      await page.getByRole("link", { name: "Classic Snowflake" }).click();
      await page
        .getByRole("button", { name: "Export SVG", exact: true })
        .waitFor();
      assert(
        page
          .url()
          .endsWith("/laboratory/snowflake?specimen=procedural-classic"),
      );
      await activate("How it works");
      await page.locator(".dossier-page").waitFor();
      await activate("Projects");
      await scene("desktop");
      await window.waitFor();
      assert.deepEqual(await glass.boundingBox(), room);
      await page.close();
      console.log(
        mobile
          ? "Touch and reduced motion passed"
          : "Pointer and keyboard passed",
      );
    }
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
