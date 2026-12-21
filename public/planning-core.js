/* GradeSpace planning rules: pure, deterministic; no DOM or network. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.GSPlanning=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  const pct=n=>finite(n)&&n>=0&&n<=100;
  const EPS=1e-8;
  function active(p){
    return !!(p&&(p.rounding&&p.rounding!=='none'||p.bonus||p.minimums?.length||Object.keys(p.drops||{}).length||Object.keys(p.retakes||{}).length));
  }
  function compare(score,mean,sd){
    return pct(score)&&pct(mean)&&finite(sd)&&sd>0&&sd<=100?{z:(score-mean)/sd,difference:score-mean}:null;
  }
  function evaluate(policy,state,course,summary,grades,sim){
    const p=policy||{};
    const fail=reason=>({status:'invalid',reason});
    const pending=()=>({status:'pending'});
    if(!summary||!Array.isArray(summary.rows)||!summary.rows.length)return pending();
    if(summary.issues?.over||summary.issues?.overMax||(!summary.overConfirmed&&Math.abs(summary.totalWeight-100)>0.005))return fail('weights');
    if(!['none','nearest','floor','ceil'].includes(p.rounding||'none')||!pct(p.bonus??0))return fail('policy');
    const rows=summary.rows.map(r=>{
      let score=r.graded?r.a.score:sim?.[r.id];
      const retake=p.retakes?.[r.id];
      if(retake){
        if(!r.graded||!finite(retake.score)||retake.score<0||!finite(r.max)||retake.score>r.max||!['replace','higher'].includes(retake.mode))return {...r,invalid:true};
        score=retake.mode==='higher'?Math.max(score,retake.score):retake.score;
      }
      return {...r,score,weight:r.w,ratio:finite(score)&&finite(r.max)&&r.max>0?score/r.max:null};
    });
    if(rows.some(r=>r.invalid||r.virtual||!finite(r.weight)||r.weight<0||r.ratio!==null&&(r.ratio<0||r.ratio>1&&!r.extra)))return fail('scores');
    if(rows.some(r=>r.ratio===null))return pending();
    for(const [id,n] of Object.entries(p.drops||{})){
      const cat=state.categories.find(k=>k.id===id&&k.courseId===course.id);
      const group=rows.filter(r=>r.a.categoryId===id);
      if(!cat||cat.dist!=='equal'||!Number.isInteger(n)||n<1||n>=group.length||group.some(r=>r.extra))return fail('drop');
      const weight=group.reduce((s,r)=>s+r.weight,0);
      const ranked=group.slice().sort((a,b)=>a.ratio-b.ratio||String(a.id).localeCompare(String(b.id)));
      ranked.forEach((r,i)=>{r.weight=i<n?0:weight/(group.length-n);});
    }
    let score=rows.reduce((s,r)=>s+r.ratio*r.weight,0)+(p.bonus||0);
    if(p.rounding==='nearest')score=Math.round(score+EPS);
    else if(p.rounding==='floor')score=Math.floor(score+EPS);
    else if(p.rounding==='ceil')score=Math.ceil(score-EPS);
    const ordered=(grades||[]).filter(g=>finite(g.min)).slice().sort((a,b)=>b.min-a.min);
    let grade=ordered.find(g=>score+EPS>=g.min)||ordered[ordered.length-1]||null;
    const failed=[];
    for(const rule of p.minimums||[]){
      if(!rule||!pct(rule.min)||!rule.type||!ordered.some(g=>g.label===rule.cap))return fail('minimum');
      const group=rows.filter(r=>r.a.type===rule.type&&r.weight>0);
      const weight=group.reduce((s,r)=>s+r.weight,0);
      if(weight<=EPS)return fail('component');
      const achieved=group.reduce((s,r)=>s+r.ratio*r.weight,0)/weight*100;
      if(achieved+EPS<rule.min){
        failed.push({type:rule.type,achieved,min:rule.min,cap:rule.cap});
        const cap=ordered.find(g=>g.label===rule.cap);
        if(grade&&ordered.indexOf(grade)<ordered.indexOf(cap))grade=cap;
      }
    }
    return {status:'ok',score,grade,failed,dropped:rows.filter(r=>r.weight===0&&r.w>0).map(r=>r.id)};
  }
  function range(fixed,courses,options){
    const credits=fixed.gpaCredits+courses.reduce((n,c)=>n+Number(c.credits||0),0);
    if(!(credits>0)||options.length!==courses.length||options.some(o=>!o.length))return null;
    const totals=[0,1].map(high=>fixed.qp+options.reduce((n,o,i)=>n+o[high?o.length-1:0].points*Number(courses[i].credits),0));
    return {low:totals[0]/credits,high:totals[1]/credits,credits};
  }
  function scenarios(fixed,courses,options,target){
    const bounds=range(fixed,courses,options);
    if(!bounds||!finite(target)||target<0||target>4||target>bounds.high+EPS)return [];
    const out=[];
    for(let policy=0;policy<3;policy++){
      const ix=options.map(()=>0);
      let qp=fixed.qp+options.reduce((n,o,i)=>n+o[0].points*Number(courses[i].credits),0);
      while(qp+EPS<target*bounds.credits){
        const candidates=options.map((o,i)=>({i,delta:ix[i]+1<o.length?(o[ix[i]+1].points-o[ix[i]].points)*Number(courses[i].credits):-1})).filter(x=>x.delta>=0);
        if(!candidates.length)break;
        candidates.sort((a,b)=>policy===1?b.delta-a.delta:policy===2?a.delta-b.delta:options[a.i][ix[a.i]].points-options[b.i][ix[b.i]].points);
        const x=candidates[0];ix[x.i]++;qp+=x.delta;
      }
      if(qp+EPS>=target*bounds.credits){
        const labels=ix.map((k,i)=>options[i][k].label);
        if(!out.some(x=>x.labels.join('|')===labels.join('|')))out.push({labels,gpa:qp/bounds.credits});
      }
    }
    return out;
  }
  // Exact two-decimal reported GPA, not a minimum target. Credit-weighted
  // integer quality points avoid binary floating-point rounding at x.xx5.
  function reportedScenarios(rows,target,limit=20){
    const unit=1000000, cap=1000000000, budget=300000;
    if(!finite(target)||target<0||target>4||Math.abs(target*100-Math.round(target*100))>EPS)
      return {status:'invalid'};
    if(!rows.length)return {status:'empty'};
    const scaled=x=>Math.round(x*unit);
    const precise=x=>finite(x)&&Math.abs(x*1000-Math.round(x*1000))<EPS;
    if(rows.some(r=>!precise(r.credits)||r.credits<=0||!Array.isArray(r.options)||
      new Set(r.options.map(g=>g.label)).size!==r.options.length||r.options.some(g=>!g.label||!precise(g.points)||g.points<0||g.points>4)))return {status:'invalid'};
    if(rows.some(r=>!r.options.length))return {status:'none'};
    const credits=rows.reduce((s,r)=>s+Math.round(r.credits*1000),0)/1000;
    const labels=[...new Set(rows.flatMap(r=>r.options.slice().sort((a,b)=>b.points-a.points).map(g=>g.label)))];
    labels.sort((a,b)=>Math.max(...rows.flatMap(r=>r.options.filter(g=>g.label===b).map(g=>g.points)))-
      Math.max(...rows.flatMap(r=>r.options.filter(g=>g.label===a).map(g=>g.points))));
    const opts=rows.map(r=>r.options.filter((g,i,a)=>a.findIndex(x=>x.label===g.label&&x.points===g.points)===i)
      .map(g=>({label:g.label,k:labels.indexOf(g.label),qp:scaled(r.credits*g.points)})).sort((a,b)=>b.qp-a.qp));
    const creditUnits=Math.round(credits*1000);
    const lower=Math.max(0,(Math.round(target*100)*2-1)*creditUnits*5);
    const upper=(Math.round(target*100)*2+1)*creditUnits*5-1;
    const n=rows.length, lo=Array(n+1).fill(0), hi=Array(n+1).fill(0);
    for(let i=n-1;i>=0;i--){lo[i]=lo[i+1]+Math.min(...opts[i].map(o=>o.qp));hi[i]=hi[i+1]+Math.max(...opts[i].map(o=>o.qp));}
    const memo=Array.from({length:n},()=>new Map());let work=0;
    const zero=labels.map(()=>0), endless=Symbol('budget');
    function solve(i,qp){
      if(qp+lo[i]>upper||qp+hi[i]<lower)return null;
      if(i===n)return {count:1,min:zero,max:zero};
      if(memo[i].has(qp))return memo[i].get(qp);
      if(++work>budget)throw endless;
      let result=null;
      for(const o of opts[i]){
        const child=solve(i+1,qp+o.qp);if(!child)continue;
        const min=child.min.map((v,j)=>v+(j===o.k?1:0)),max=child.max.map((v,j)=>v+(j===o.k?1:0));
        if(!result)result={count:child.count,min,max};
        else{result.count=Math.min(cap,result.count+child.count);result.min=result.min.map((v,j)=>Math.min(v,min[j]));result.max=result.max.map((v,j)=>Math.max(v,max[j]));}
      }
      memo[i].set(qp,result);return result;
    }
    try{
      const root=solve(0,0);if(!root)return {status:'none',credits};
      const possible=rows.map(()=>new Set()),seen=rows.map(()=>new Set());
      function collect(i,qp){
        if(i===n||seen[i].has(qp))return;seen[i].add(qp);
        for(const o of opts[i])if(solve(i+1,qp+o.qp)){possible[i].add(o.label);collect(i+1,qp+o.qp);}
      }
      collect(0,0);const samples=[];
      function sample(i,qp,path){
        if(samples.length>=limit)return;
        if(i===n){samples.push({labels:path,gpa:qp/unit/credits});return;}
        for(const o of opts[i])if(solve(i+1,qp+o.qp))sample(i+1,qp+o.qp,[...path,o.label]);
      }
      sample(0,0,[]);
      return {status:'ok',credits,count:root.count,capped:root.count===cap,
        counts:labels.map((label,i)=>({label,min:root.min[i],max:root.max[i]})),
        possible:possible.map(s=>[...s]),samples};
    }catch(e){if(e===endless)return {status:'complex'};throw e;}
  }
  return {active,compare,evaluate,range,scenarios,reportedScenarios};
});
