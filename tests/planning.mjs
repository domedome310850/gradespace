import { readFileSync } from 'node:fs';
function run(read,URLCtor=URL) {
  let passed=0;
  function check(name,ok){if(!ok)throw Error(name);console.log('PASS '+name);passed++;}
  const html=read('public/index.html'), core=read('public/planning-core.js'), sw=read('public/sw.js');
  const mod={exports:{}};new Function('module',core)(mod);const P=mod.exports;
  let parsed=0;for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)){if(m[1].trim()){new Function(m[1]);parsed++;}}
  check('all inline scripts parse',parsed>=3);
  const calcSource=html.slice(html.indexOf('var Calc = (function'),html.indexOf('/* Stable course colors'));
  const C=new Function('GSPlanning',calcSource+';return Calc;')(P);
  const gs=[{label:'A',min:80,points:4},{label:'C',min:60,points:2},{label:'D',min:40,points:1},{label:'F',min:0,points:0}];
  const c={id:'c',credits:3,gradingMode:'criterion',scaleId:'s'}, state={categories:[{id:'q',courseId:'c',dist:'equal',weight:20}],scales:[{id:'s',grades:gs}],settings:{defaultScaleId:'s'},assessments:[]};
  const row=(id,type,weight,score,cat)=>({id,a:{id,type,score,categoryId:cat},graded:score!==null,max:100,w:weight,virtual:false,extra:false});
  const sum={rows:[row('q1','quiz',10,20,'q'),row('q2','quiz',10,100,'q'),row('f','final',40,35),row('a','assignment',40,100)],totalWeight:100,issues:{}};
  check('positive Z score',Math.abs(P.compare(72,60,10).z-1.2)<1e-9);
  check('SD zero rejected',P.compare(72,60,0)===null);
  check('negative Z score',P.compare(40,60,10).z===-2);
  check('missing statistics rejected',P.compare(null,60,10)===null);
  let x=P.evaluate({drops:{q:1}},state,c,sum,gs);
  check('drop lowest',x.status==='ok'&&x.score===74&&x.dropped[0]==='q1');
  x=P.evaluate({drops:{q:1},bonus:6,minimums:[{type:'final',min:40,cap:'D'}]},state,c,sum,gs);
  check('component minimum cap and bonus',x.score===80&&x.grade.label==='D');
  x=P.evaluate({retakes:{f:{score:60,mode:'higher'}},rounding:'nearest'},state,c,sum,gs);
  check('retake and rounding',x.score===76);
  check('invalid drop',P.evaluate({drops:{q:2}},state,c,sum,gs).status==='invalid');
  check('invalid weight',P.evaluate({},state,c,{...sum,totalWeight:90},gs).status==='invalid');
  const pending={...sum,rows:sum.rows.map(r=>r.id==='f'?{...r,graded:false,a:{...r.a,score:null}}:r)};
  check('unknown scores do not become zero',P.evaluate({},state,c,pending,gs).status==='pending');
  check('simulation and inclusive minimum',P.evaluate({minimums:[{type:'final',min:40,cap:'F'}]},state,c,pending,gs,{f:40}).grade.label==='C');
  check('cap cannot raise an existing grade',P.evaluate({minimums:[{type:'final',min:40,cap:'A'}]},state,c,sum,gs).grade.label==='C');
  const fixed={gpaCredits:3,qp:9},courses=[{credits:3},{credits:2}],opts=[gs.slice().reverse(),gs.slice().reverse()];
  check('GPA range weighted',P.range(fixed,courses,opts).high===3.625&&P.range(fixed,courses,opts).low===1.125);
  const scenarios=P.scenarios(fixed,courses,opts,3.5);
  check('reverse GPA feasible scenarios',scenarios.length>0&&scenarios.every(x=>x.gpa>=3.5));
  check('unreachable GPA',P.scenarios(fixed,courses,opts,4).length===0);
  const standard=['A','B+','B','C+','C','D+','D','F'].map((label,i)=>({label,points:i===7?0:4-i*.5}));
  const reportRows=Array.from({length:4},()=>({credits:3,options:standard}));
  reportRows[0].options=standard.slice(0,1);reportRows[1].options=standard.slice(0,2);
  const matched=P.reportedScenarios(reportRows,3.63);
  check('reported 3.63 exact rounded match: seven combinations',matched.status==='ok'&&matched.count===7&&matched.samples.length===7&&matched.samples.every(x=>x.gpa===3.625));
  check('grade count ranges include known A',matched.counts.find(x=>x.label==='A').min===1&&matched.counts.find(x=>x.label==='A').max===3&&matched.counts.find(x=>x.label==='B+').max===3);
  check('only feasible grade labels appear per course',matched.possible[0].join()==='A'&&matched.possible[1].includes('B+')&&!matched.possible[2].includes('C'));
  check('reported GPA upper rounding edge excluded',P.reportedScenarios([{credits:1,options:[{label:'X',points:3.635}]}],3.63).status==='none');
  check('reported GPA lower rounding edge included',P.reportedScenarios([{credits:1,options:[{label:'X',points:3.625}]}],3.63).status==='ok');
  check('reported GPA weighted fractional credits',P.reportedScenarios([{credits:1.5,options:[standard[0]]},{credits:3,options:[standard[1]]}],3.67).count===1);
  check('reported GPA 0 and 4 valid',P.reportedScenarios([{credits:1,options:standard}],0).count===1&&P.reportedScenarios([{credits:1,options:standard}],4).count===1);
  check('unreachable and empty GPA assumptions',P.reportedScenarios([{credits:3,options:[]}],3.63).status==='none'&&P.reportedScenarios([],3.63).status==='empty');
  check('sample cap never truncates number of cases',P.reportedScenarios(reportRows,3.63,2).count===7&&P.reportedScenarios(reportRows,3.63,2).samples.length===2);
  // Brute-force oracle for varied weights and every rounded GPA.
  const weighted=[{credits:1.5,options:standard.slice(0,3)},{credits:2,options:standard.slice(1,5)},{credits:3,options:standard.slice(0,5)}];
  const oracle=new Map();
  for(const a of weighted[0].options)for(const b of weighted[1].options)for(const c of weighted[2].options){
    const q=(1.5*a.points+2*b.points+3*c.points)/6.5;
    const k=Math.round(q*100+1e-9)/100;oracle.set(k,(oracle.get(k)||0)+1);
  }
  check('exact solver agrees with brute-force weighted oracle',[...oracle].every(([g,n])=>P.reportedScenarios(weighted,g).count===n));
  state.assessments=sum.rows.map(r=>({...r.a,courseId:c.id,max:r.max,weight:r.w,status:'graded'}));
  const reportState={...state,years:[{id:'y'}],semesters:[{id:'s1',yearId:'y',officialGpa:3.63}],courses:[{...c,semesterId:'s1',finalGrade:'A'}]};
  check('reported semester trend does not overwrite cumulative course GPA',C.trend(reportState)[0].semC===3.63&&C.trend(reportState)[0].cumC===4);
  check('legacy weighted score unchanged',C.courseSummary(c,state).earned===66);
  check('advanced final result integrated',C.courseGrade({...c,advancedPolicy:{drops:{q:1},bonus:6}},state).label==='A');
  check('official grade immutable',C.courseGrade({...c,finalGrade:'D',advancedPolicy:{bonus:100}},state).label==='D');
  check('norm grade remains unknown',C.courseGrade({...c,gradingMode:'norm',advancedPolicy:{bonus:100}},state).kind==='none');
  // Approved over-100 totals are additive points, never rescaled to 100.
  const overState={...state,categories:[],assessments:[
    {id:'a',courseId:'c',type:'assignment',weight:80,max:100,score:90,status:'graded'},
    {id:'b',courseId:'c',type:'final',weight:40,max:100,score:null,status:'pending',predicted:90}
  ]};
  const approved={...c,approvedWeightTotal:120}, pendingOver=C.courseSummary(c,overState);
  check('unconfirmed overweight blocks estimated grade',pendingOver.issues.over&&pendingOver.expected===null&&C.courseGrade(c,overState).kind==='none');
  const partial=C.courseSummary(approved,overState);
  check('confirmed 120 keeps raw points, actual remaining and ceiling',partial.overConfirmed&&!partial.issues.over&&partial.earned===72&&partial.remaining===40&&partial.maxPossible===112&&partial.expected===108);
  check('confirmed overweight estimate uses original cutoffs',C.courseGrade(approved,overState).label==='A');
  check('confirmation is course-specific',C.weightNeedsApproval({...c,id:'other'},120));
  check('changed total needs new confirmation',C.weightNeedsApproval(approved,121)&&!C.weightNeedsApproval(approved,120.00000000001));
  const allOver={...overState,assessments:overState.assessments.map(a=>({...a,score:100,status:'graded'}))};
  check('unconfirmed completed overweight not calculated',!C.courseSummary(c,allOver).complete&&C.courseGrade(c,allOver).kind==='none');
  const oneFifty={...allOver,assessments:allOver.assessments.map(a=>a.id==='b'?{...a,weight:50,score:70}:{...a,weight:100,score:60})};
  const c150={...c,approvedWeightTotal:150};
  check('150% example: 60 base + 35 extra is 95 points, not 63.3%',C.courseGrade(c150,oneFifty).pct===95&&C.courseGrade(c150,oneFifty).label==='A');
  check('confirmed all graded can exceed 100',C.courseSummary(approved,allOver).complete&&C.courseGrade(approved,allOver).pct===120&&C.courseGrade(approved,allOver).label==='A');
  check('confirmed GPA stays within grade scale',C.gpaStats([approved],allOver,'estimated').gpa===4&&C.gpaStats([approved],allOver,'confirmed').gpa===null);
  check('official grade never overridden',C.courseGrade({...c,finalGrade:'D'},allOver).label==='D');
  check('norm-referenced grade not inferred',C.courseGrade({...approved,gradingMode:'norm'},allOver).kind==='none');
  const invalidRaw={...allOver,assessments:allOver.assessments.map(a=>({...a,score:105}))};
  check('weight approval does not allow raw scores beyond max',C.courseGrade(approved,invalidRaw).kind==='none'&&C.courseSummary(approved,invalidRaw).issues.overMax===2);
  const bonusRaw={...allOver,assessments:allOver.assessments.map(a=>({...a,score:110,extra:true}))};
  check('explicit raw extra credit remains additive',Math.abs(C.courseGrade(approved,bonusRaw).pct-132)<1e-8);
  check('advanced bonus applied once to approved total',C.courseGrade({...approved,advancedPolicy:{bonus:5}},allOver).pct===125);
  check('advanced rules reject unconfirmed overage',P.evaluate({bonus:5},allOver,c,C.courseSummary(c,allOver),gs).status==='invalid');
  check('underweight unchanged and not complete',!C.courseSummary(c,{...allOver,assessments:[allOver.assessments[0]]}).complete&&C.courseSummary(c,{...allOver,assessments:[allOver.assessments[0]]}).issues.under);
  const catOver={...overState,categories:[{id:'empty',courseId:'c',dist:'equal',weight:20}]};
  check('empty planned category included in weight confirmation',C.courseSummary(approved,catOver).totalWeight===140&&C.courseSummary(approved,catOver).issues.over);

  const cf=html.slice(html.indexOf('  function confirmedFloors('),html.indexOf('  function gradingSummary('));
  const floors=new Function(cf+';return confirmedFloors;')();
  check('scan sparse D floor',floors({referencing:'norm',minimumGrades:{D:40}}).D===40);
  check('scan contradictory cutoffs rejected',Object.keys(floors({referencing:'norm',minimumGrades:{A:40,D:50}})).length===0);
  check('scan does not accept criterion as norm floor',Object.keys(floors({referencing:'criterion',minimumGrades:{D:40}})).length===0);
  const fl=html.slice(html.indexOf('function normFloorsFor('),html.indexOf('function GradingAndGap('));
  const textFor=new Function('hasAdvanced','gradingModeFor','isNum','t','fmtT',fl+';return normFloorText;')(c=>P.active(c.advancedPolicy),c=>c.gradingMode,Number.isFinite,(k,v)=>k+JSON.stringify(v),String);
  const nc={gradingMode:'norm',normFloors:{D:40,C:55}};
  check('floor below threshold not failed',textFor(nc,{earned:39.99,issues:{}}).includes('floorMissing')&&!textFor(nc,{earned:39.99,issues:{}}).includes('floorReached'));
  check('floor reached at exact boundary',textFor(nc,{earned:40,issues:{}}).includes('floorReached'));
  check('floor suppressed under advanced rules',textFor({...nc,advancedPolicy:{bonus:1}},{earned:40,issues:{}})===null);
  const ps=html.slice(html.indexOf('var PasteScores ='),html.indexOf('var Fuzzy ='));
  const paste=new Function(ps+';return PasteScores;')();
  const rows=paste.parse('Quiz 1\t0\t10\nFinal Exam\t\t50\nHomework\t8\t10');
  check('MCV TSV import preserves zero and pending',rows.length===3&&rows[0].score===0&&rows[1].score===null&&rows[2].score===8);
  check('MCV standard format',paste.parse('Midterm Exam 35 / 50')[0].score===35);
  const manifest=JSON.parse(read('public/manifest.webmanifest'));
  check('PWA manifest and icon',manifest.display==='standalone'&&manifest.icons.length>0&&read('public/app-icon.svg').includes('<svg'));
  const handlers={},self={location:{origin:'https://example.test'},addEventListener:(name,fn)=>handlers[name]=fn};
  const mockCache={open:async()=>({put:async()=>{},match:async()=>null})};
  new Function('self','caches','fetch','URL',sw)(self,mockCache,async()=>({ok:true,clone(){return this;}}),URLCtor);
  function intercepted(url,method='GET',mode='cors'){let yes=false;handlers.fetch({request:{url,method,mode},respondWith:p=>{yes=true;p.catch(()=>{});}});return yes;}
  check('PWA shell intercepted',intercepted('https://example.test/planning-core.js'));
  check('PWA private RPC never cached',!intercepted('https://example.test/rpc/gs_load')&&!intercepted('https://x.supabase.co/rest/v1/rpc/gs_load')&&!intercepted('https://example.test/','POST'));
  check('ICS reminder applies to all events',html.includes("L.push('BEGIN:VALARM'")&&!html.includes("if (e.exam) L.push('BEGIN:VALARM'"));
  const examSource=html.slice(html.indexOf('function examEnded('),html.indexOf('function setExamCompleted('));
  const parseSource=html.slice(html.indexOf('function parseTimeRange('),html.indexOf('// Bangkok local time'));
  const E=new Function('C',parseSource+examSource+';return {examEnded,examCompleted};')({isGraded:a=>a.status==='graded'});
  const exam={date:'2026-11-24',time:'13:00-16:00'};
  check('same-day exam remains upcoming before end',!E.examEnded(exam,new Date('2026-11-24T08:59:00Z')));
  check('same-day exam done at Bangkok end time',E.examEnded(exam,new Date('2026-11-24T09:00:00Z')));
  check('unknown exam time does not assume completion today',!E.examEnded({date:'2026-11-24'},new Date('2026-11-24T11:00:00Z')));
  check('past exam is done with no score',E.examEnded({date:'2026-11-23'},new Date('2026-11-24T00:00:00Z')));
  check('future exam stays upcoming',!E.examEnded({date:'2026-11-25'},new Date('2026-11-24T11:00:00Z')));
  check('manual exam completion does not need score',E.examCompleted({id:'c',examCompleted:{fin:true}},{assessments:[]},'fin',null));
  check('completion is per exam',!E.examCompleted({id:'c',examCompleted:{fin:true}},{assessments:[]},'mid',null));
  check('graded final detected',E.examCompleted({id:'c'},{assessments:[{courseId:'c',type:'final',status:'graded'}]},'fin',null));
  console.log('Planning checks passed: '+passed);
}
run(path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'));
