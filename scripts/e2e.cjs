// Browser check at 375px and 1280px, EN and 繁中, against a preview or production URL.
//   PLAYWRIGHT=/path/to/node_modules/playwright node scripts/e2e.cjs <base-url> <step> <yyyy-mm-dd>
// Checks: the step is in the STATUS pill, STATUS body and ROADMAP; no sideways scroll; no console errors. Analytics requests are answered
// here and never sent, so a test run does not count as visitors.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const [,,base,step,date]=process.argv;
if(!base||!step||!date){console.error('usage: e2e.cjs <base-url> <step> <yyyy-mm-dd>');process.exit(64)}
(async()=>{const b=await chromium.launch();
const rs=await Promise.all([[375,'en'],[375,'zh'],[1280,'en'],[1280,'zh']].map(async([w,l])=>{
 const c=await b.newContext({viewport:{width:w,height:900}});let held=0;await c.route(/posthog\.com/,r=>{held++;return r.fulfill({status:200,body:'{}'})});const p=await c.newPage();const errs=[];
 p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(base,{waitUntil:'load',timeout:40000});
 if(l==='zh'){await p.locator('button,a').filter({hasText:/^(繁中|中文|繁|繁體中文|中)$/}).first().click();}
 await p.waitForTimeout(800);
 const r=await p.evaluate(([l,step,date])=>{document.querySelectorAll('details').forEach(d=>d.open=true);document.querySelectorAll('script').forEach(s=>s.remove());const t=document.body.textContent;const en=l==='en';
  return{status:document.querySelector('.status').textContent.includes(en?`Step ${step} done`:`第 ${step} 步完成`),body:t.includes(en?`Step ${step} (${date})`:`第 ${step} 步（${date}）`),road:t.includes(en?`done ${date}`:`${date} 完成`),noOverflow:document.documentElement.scrollWidth<=innerWidth}},[l,step,date]);
 const ok=Object.values(r).every(Boolean)&&!errs.length;console.log(ok?'ok':'FAIL',w,l,JSON.stringify(r),'analytics held:'+held,errs.slice(0,3));return ok}));
await b.close();process.exit(rs.every(Boolean)?0:1)})().catch(e=>{console.error(String(e).slice(0,500));process.exit(2)});
