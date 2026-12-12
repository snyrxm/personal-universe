const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");

(async () => {
  const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      window.pointerSamples = [];
      window.__organismPointerDiagnostic = value => { if (value) window.pointerSamples.push(value); };
    });
    await page.goto("http://127.0.0.1:5186/");
    await page.locator(".hero-stage canvas").waitFor();
    const canvas = await page.locator(".hero-stage canvas").boundingBox();
    const heading = await page.locator(".hero-copy h1").boundingBox();
    const lead = await page.locator(".hero-lead").boundingBox();
    const button = await page.getByRole("button", { name: "Explore my work" }).boundingBox();
    const targets = [
      [canvas.x + canvas.width * .82, canvas.y + canvas.height * .28, "open field"],
      [heading.x + heading.width * .4, heading.y + heading.height * .5, "heading"],
      [lead.x + lead.width * .5, lead.y + lead.height * .5, "supporting text"],
      [button.x + button.width * .5, button.y + button.height * .5, "button"],
      [canvas.x + canvas.width * .7, canvas.y + canvas.height * .72, "return to field"],
    ];
    const observations=[];
    for (const [x,y,region] of targets) {
      await page.mouse.move(x,y,{steps:12});
      await page.waitForTimeout(160);
      const sample=await page.evaluate(()=>window.pointerSamples.at(-1));
      assert(sample?.inside, `${region}: renderer did not see pointer inside hero`);
      const expected=[(x-canvas.x)/canvas.width*2-1, 1-(y-canvas.y)/canvas.height*2];
      assert(Math.abs(sample.input[0]-expected[0])<.015 && Math.abs(sample.input[1]-expected[1])<.015,`${region}: renderer coordinates do not match canvas projection`);
      assert(Math.hypot(sample.consumed[0]-expected[0],sample.consumed[1]-expected[1])<.12,`${region}: shader cursor did not follow pointer`);
      assert(sample.force>0,`${region}: shader interaction force is inactive`);
      observations.push({region,normalized:sample.input,consumed:sample.consumed,force:sample.force});
    }
    assert(observations[1].consumed[0]!==observations[0].consumed[0],"crossing onto heading reset pointer response");
    const beforeScroll=await page.evaluate(()=>scrollY);
    await page.mouse.wheel(0,560);
    await page.waitForTimeout(250);
    assert((await page.evaluate(()=>scrollY))>beforeScroll,"vertical page scrolling is blocked");
    const buttonNow=await page.getByRole("button",{name:"Explore my work"}).boundingBox();
    await page.mouse.click(buttonNow.x+buttonNow.width/2,buttonNow.y+buttonNow.height/2);
    assert(page.url().includes("/universe"),"hero button activation was lost");
    await page.goBack();
    const hero=await page.locator(".hero-section").boundingBox();
    await page.mouse.move(hero.x+hero.width+30,hero.y+hero.height+40,{steps:8});
    await page.waitForTimeout(500);
    const exited=await page.evaluate(()=>window.pointerSamples.at(-1));
    assert(exited && !exited.inside,"leaving hero did not clear active pointer force");
    assert(Math.hypot(exited.consumed[0]+5,exited.consumed[1]+5)<.9,"pointer recovery did not ease toward neutral");
    const reentry=[canvas.x+canvas.width*.52,canvas.y+canvas.height*.55];
    await page.mouse.move(...reentry,{steps:10});
    await page.waitForTimeout(180);
    const entered=await page.evaluate(()=>window.pointerSamples.at(-1));
    assert(entered.inside && entered.force>0,"re-entering hero failed to reactivate interaction");
    const expectedReentry=[(reentry[0]-canvas.x)/canvas.width*2-1,1-(reentry[1]-canvas.y)/canvas.height*2];
    assert(Math.hypot(entered.consumed[0]-expectedReentry[0],entered.consumed[1]-expectedReentry[1])<.16,"re-entry cursor coordinates jumped or lagged");
    await fs.mkdir("release/experience-review",{recursive:true});
    await page.screenshot({path:"release/experience-review/pointer-polished.png"});
    assert.equal(errors.length,0,errors.join("\n"));
    console.log(JSON.stringify({observations,exited:{inside:exited.inside,consumed:exited.consumed},reentered:entered.consumed,scroll:true,button:true,errors}));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
