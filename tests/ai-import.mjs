import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('var Calc = (function'),html.indexOf('/* ===== GradeSpace search matching'));
const {Calc,Store,Scan}=new Function(source+'\nreturn {Calc,Store,Scan};')();
const parse=new Function('Calc',html.slice(html.indexOf('var ASKAI_TYPES ='),html.indexOf('function AskAiModal('))+'\nvar ASKAI_TAG="gradespace"; return parseAskAi;')(Calc);
const d=Store.emptyState(), sem='s';
d.years=[{id:'y',level:1}];d.semesters=[{id:sem,yearId:'y',kind:'s1'}];
d.courses=[{id:'c',semesterId:sem,code:'TEST',name:'Example',scaleId:d.settings.defaultScaleId}];
d.assessments=[
 ['Midterm','midterm',35,50,30,null],
 ['Final','final',45,60,null,null],
 ['Homework','homework',20,10,null,10]
].map(([name,type,weight,max,score,predicted],i)=>Store.newAssessment('c',{id:'r'+i,name,type,weight,max,score,predicted,status:score===null?'pending':'graded'}));
const sc={code:'TEST',courseTotal:{kind:'final',score:71,max:100},assessments:[]};
const resolved=Scan.resolveTotal(d,sem,sc);
assert.equal(resolved.course.assessments[0].score,40);
assert.equal(resolved.course.assessments[0]._prediction,true);
assert.equal(Scan.totalConflicts(d,sem,[resolved.course],[true]).length,0);
const copy=JSON.parse(JSON.stringify(d));
Scan.apply(copy,sem,Scan.cleanImport([resolved.course]),[true],{loose:true});
assert.equal(copy.assessments[1].score,null);
assert.equal(copy.assessments[1].predicted,40);
assert.equal(Calc.courseSummary(copy.courses[0],copy).expected,71);
assert.equal(Calc.courseSummary(copy.courses[0],copy).totalWeight,100);
assert.equal(Calc.courseSummary(copy.courses[0],copy).earned,21);
assert.deepEqual(Scan.weightConflicts(d,sem,[{code:'TEST',assessments:[{name:'Remaining',type:'custom',weight:65,max:65,score:40}]}],[true]),['TEST']);
resolved.course.assessments[0].skip=true;
assert.equal(Scan.totalConflicts(d,sem,[resolved.course],[true]).length,1);
const unknown=JSON.parse(JSON.stringify(d));unknown.assessments[2].predicted=null;
assert.equal(Scan.resolveTotal(unknown,sem,sc).error,'askai.totalUnknown');
const prediction=parse(JSON.stringify({gradespace:2,courses:[{code:'TEST',assessments:[{name:'Final',type:'final',predicted:40,max:60}]}]}));
assert.equal(prediction.courses[0].assessments[0]._prediction,true);
const actual=parse(JSON.stringify({gradespace:2,courses:[{code:'TEST',assessments:[{name:'Midterm',type:'midterm',score:30,max:50}]}]}));
assert.equal(actual.courses[0].assessments[0]._prediction,false);
console.log('AI import reconciliation tests passed');
