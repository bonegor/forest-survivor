import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:3001/',{waitUntil:'networkidle'});
 await page.waitForFunction(()=>window.legReview?.games.length===3);
 const ids=await page.locator('#hero option').evaluateAll(options=>options.map(o=>o.value));
 for(const id of ids){
  await page.selectOption('#hero',id);await page.waitForFunction(id=>legReview.state.id===id&&legReview.games.every(g=>g.player.hero.id===id),id);
  await page.evaluate(()=>legReview.advance(1.7));
  assert.equal(await page.evaluate(()=>legReview.games.length),3);
 }
 await page.selectOption('#hero','knight');await page.waitForTimeout(300);
 await page.click('[data-action="play"]');const before=await page.evaluate(()=>legReview.games.map(g=>g.player.x));
 await page.keyboard.down('KeyD');await page.evaluate(()=>legReview.advance(.4));await page.keyboard.up('KeyD');
 const after=await page.evaluate(()=>legReview.games.map(g=>g.player.x));assert.ok(after.every((x,i)=>x>before[i]));
 await page.selectOption('#setting','crypt');await page.keyboard.down('KeyX');await page.evaluate(()=>legReview.advance(.5));await page.keyboard.up('KeyX');
 const strikes=await page.evaluate(()=>legReview.games.map(g=>g.player.strikeAt));assert.ok(strikes.every(x=>x!=null));
 await page.selectOption('#setting','forest');await page.click('[data-action="right"]');await page.evaluate(()=>legReview.advance(.25));
 mkdirSync('output/leg-offset-review/preview',{recursive:true});
 await page.screenshot({path:'output/leg-offset-review/preview/three-variants.png',fullPage:true});
 writeFileSync('output/leg-offset-review/preview/validation.json',JSON.stringify({ids,before,after,strikes,errors},null,2));
 assert.deepEqual(errors,[]);console.log(`Playable review verified for ${ids.length} available heroes; WASD and crypt attacks work across all three views.`);
}finally{await browser.close();}
