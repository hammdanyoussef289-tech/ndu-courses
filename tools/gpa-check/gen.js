const { chromium } = require('playwright');
const C = [['c01',1],['c02',3],['c03',3],['c06',1],['c07',2],['c08',2],['c09',2],['c10',7],['c11',1],['c12',13],['c13',3],['c04',6],['c05',4]];
const GR = {'A+':[96,100,1],'A':[93,96,1],'A-':[90,93,0],'B+':[86,89.99,1],'B':[83,86,1],'B-':[80,83,0],'C+':[76,79.99,1],'C':[73,76,1],'C-':[70,73,0],'D':[65,69.99,0]};
function cls(m){ if(m>96)return'A+';if(m>93)return'A';if(m>=90)return'A-';if(m>86)return'B+';if(m>83)return'B';if(m>=80)return'B-';if(m>76)return'C+';if(m>73)return'C';if(m>=70)return'C-';return'D';}
let seed=11; const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:8765/gpa.html');
  await p.evaluate(()=>localStorage.setItem('ndu.lang','en'));
  const out=[];
  for (let i=0;i<600;i++){
    const n = 1+Math.floor(rnd()*13); const ids=[...C].sort(()=>rnd()-0.5).slice(0,n);
    const exact = rnd()<0.75; const sel={}, mk={};
    const base = 72+rnd()*28;
    ids.forEach(([id])=>{ let m=Math.max(66,Math.min(100,Math.round(base+(rnd()-0.5)*10))); sel[id]=cls(m); if(exact) mk[id]=m; });
    const r=rnd(); const goal = r<0.3?{k:'h1',c:85}: r<0.6?{k:'h2',c:85}:{k:'c',c:Math.round((65+rnd()*35)*100)/100};
    await p.evaluate(([s,m,g])=>{localStorage.setItem('ndu53-gpa-v1',JSON.stringify(s));localStorage.setItem('ndu53-gpa-marks-v1',JSON.stringify(m));localStorage.setItem('ndu53-gpa-goal-v1',JSON.stringify(g));},[sel,mk,goal]);
    await p.reload(); await p.waitForSelector('#proj:not([hidden])');
    const txt = await p.$eval('#proj .proj-b', n=>n.innerText);
    out.push({sel,mk,goal,txt});
  }
  require('fs').writeFileSync('/tmp/gpa-cases.json', JSON.stringify(out));
  await b.close();
})();
