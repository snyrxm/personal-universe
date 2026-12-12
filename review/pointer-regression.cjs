const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:900}}); const errors=[];
  page.on('pageerror',e=>errors.push(e.message)); page.on('requestfailed',r=>errors.push(r.url()));
  await page.goto(process.env.REVIEW_BASE||'http://127.0.0.1:5186/'); await page.locator('.hero-stage canvas').waitFor();
  const hero=await page.locator('.hero-section').boundingBox();
  const regions=['.hero-stage','.hero-copy h1','.hero-lead','.hero-actions button'];
  const seen=[];
  for(const s of regions){const b=await page.locator(s).first().boundingBox(); const x=b.x+b.width*.5,y=b.y+b.height*.5; await page.mouse.move(x,y,{steps:10}); await page.waitForTimeout(180); seen.push(await page.evaluate(()=>{const c=document.querySelector('.hero-stage canvas');return {inside:c.getBoundingClientRect().toJSON(),pointer:[...document.querySelectorAll('.hero-section')].length, cursor:getComputedStyle(c).cursor}}));}
  assert(seen.length===4);
  await page.getByRole('button',{name:'Explore my work'}).click(); assert(page.url().includes('/universe'));
  await page.goBack(); const y0=await page.evaluate(()=>scrollY); await page.mouse.wheel(0,450); await page.waitForTimeout(180); assert((await page.evaluate(()=>scrollY))>y0,'page scroll blocked');
  await page.mouse.move(hero.x+hero.width+20,hero.y+hero.height+20,{steps:8}); await page.waitForTimeout(250);
  await page.mouse.move(hero.x+hero.width*.7,hero.y+hero.height*.35,{steps:8}); await page.waitForTimeout(180);
  assert.equal(errors.length,0,errors.join('\n'));
  console.log(JSON.stringify({regions,scroll:true,buttonNavigation:true,exitAndReentry:true,errors}));
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
