import assert from 'node:assert/strict';
import {createAcademy} from '../academy.js';
import {rosterStatusValues,nextRosterStatus,pairedPeriods} from '../roster-status.js';
assert.deepEqual(rosterStatusValues(),{attendance:'present',homework_status:'완료',attitude:'좋음'});
assert.deepEqual(rosterStatusValues({attendance:'absent',homework_status:'미완료',attitude:'집중 도움 필요'}),{attendance:'absent',homework_status:'미완료',attitude:'집중 필요'});
assert.equal(nextRosterStatus('attendance','absent'),'present');
assert.equal(nextRosterStatus('attitude','보통'),'집중 필요');
const pair=['1600-1650','1700-1750'];
const pairInput=pair.map(period=>({period,studentId:'b',lessonType:'개별지도',teacherIds:['t']}));
for(const p of pair)assert.deepEqual(pairedPeriods([...pairInput].reverse(),'b',p),pair);
for(const exception of [{period:'1400-1450'},{teacherIds:['other']},{lessonType:'정규'},{studentId:'a'}]){
 assert.deepEqual(pairedPeriods([pairInput[0],{...pairInput[1],...exception}],'b',pair[0]),[pair[0]]);
}
const original={document:globalThis.document,setInterval:globalThis.setInterval,localStorage:globalThis.localStorage,alert:globalThis.alert};
const listeners=new Map();globalThis.document={addEventListener:(type,fn)=>listeners.set(type,[...(listeners.get(type)||[]),fn]),querySelector:()=>null,querySelectorAll:()=>[]};
globalThis.setInterval=()=>0;globalThis.localStorage={getItem:()=>null};globalThis.alert=()=>{};
try{
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date());
 const state={students:[{id:'a',name:'학생가',active:true},{id:'b',name:'학생나',active:true}],teachers:[{id:'t',name:'담당강사',active:true}],schedules:[],academicEvents:[],records:[],periods:[]};
 const sessions=[{student_id:'a',period:'1500-1600',teacher_ids:['t']},{student_id:'a',period:'1700-1800',teacher_ids:['t']},{student_id:'b',period:'1500-1600',teacher_ids:['t']}];
 let records=[{id:'old',kind:'lesson_draft',student_id:'a',day,status:'draft',title:'기존 수업',body:{period:'1500-1600',content:'기존 개별 내용',assignment:'기존 과제',attendance:'absent',homework_status:'미완료',attitude:'집중 도움 필요'},updated_at:'v0'}];
 let writes=[],failure='',version=0,publishes=0;
 const db={from(table){return {select(){return this},eq(){return this},order(){return this},range(){return this},then(resolve){resolve({data:table==='academy_items'?structuredClone(records):[]})}}},async rpc(name,args){
 if(name==='academy_lesson_sessions')return {data:sessions};if(name==='academy_children')return {data:[]};
 if(name==='academy_publish'){publishes++;return {data:true};}
 if(name==='academy_save'){const i=args.p_item;if(i.student_id===failure)return {error:{message:'모의 저장 실패'}};if(i.id==='old')assert.equal(args.p_expected,records.find(r=>r.id==='old').updated_at);const data={...structuredClone(i),updated_at:'v'+(++version)};records=records.filter(r=>r.id!==i.id).concat(data);writes.push(data);return {data};}return {data:[]};}};
 const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const academy=createAcademy({db,context:()=>({session:{id:'t',role:'admin'},state,modalOpen:false}),refresh:()=>{},notices:()=>'',escape:h});await academy.load();
 const dispatch=async(type,e)=>{let stopped=false;e.stopImmediatePropagation=()=>stopped=true;for(const fn of listeners.get(type)||[]){await fn(e);if(stopped)break;}};
 const click=(ac,id='')=>dispatch('click',{target:{closest:s=>s==='[data-ac]'?{dataset:{ac,id}}:null},preventDefault(){}});
 const filter=p=>dispatch('change',{target:{value:p,matches:s=>s==='[data-pending-period]',closest:()=>null}});
 let html=academy.render('home');assert.match(html,/집중 필요/);assert.match(html,/과제 미완료/);assert.equal(writes.length,0,'rendering defaults must not save');
 await click('pending-status',JSON.stringify(['b','1500-1600','attitude']));await click('pending-status',JSON.stringify(['b','1500-1600','attitude']));
 assert.equal(writes.length,0,'cycling is pending until explicit save');
 await filter('1700-1800');await filter('1500-1600');html=academy.render('home');assert.match(html,/변경됨/);
 failure='b';await click('pending-status-save');assert.match(academy.render('home'),/실패 1건/);assert.match(academy.render('home'),/변경됨/);
 failure='';await click('pending-status-save');
 assert.equal(publishes,0);assert(writes.every(i=>i.body.period==='1500-1600'),'hidden period must not be written');
 assert.equal(records.filter(i=>i.kind==='lesson_draft').length,1,'status-only save must not manufacture blank journal drafts');
 const draft=records.find(i=>i.id==='old');assert.equal(draft.body.content,'기존 개별 내용');assert.equal(draft.body.assignment,'기존 과제');assert.equal(draft.body.attendance,'absent');assert.equal(draft.body.homework_status,'미완료');
 const attendance=records.find(i=>i.kind==='attendance'&&i.student_id==='b');assert.equal(attendance.status,'present');assert.equal(attendance.body.attitude,'집중 필요');assert.equal(attendance.body.homework_status,'완료');assert.equal(records.filter(i=>i.kind==='attendance'&&i.student_id==='b').length,1);
 await academy.load();assert.match(academy.render('home'),/집중 필요/);assert(!academy.render('home').includes('ac-roster-unsaved">변경됨'));
 sessions.splice(0,sessions.length,...pair.map(period=>({student_id:'b',period,teacher_ids:['t'],lesson_type:'개별지도'})));
 records.push({id:'partner',kind:'attendance',student_id:'b',day,status:'present',body:{period:pair[1],attitude:'보통',homework_status:'일부'},updated_at:'v1'});
 await academy.load();await filter('');
 html=academy.render('home');
 assert.equal((html.match(/data-ac="pending-status"/g)||[]).length,5,'one attendance plus homework and attitude for both periods');
 assert.match(html,/16:00–17:50 연속/);
 for(const p of pair){
   await filter(p);
   html=academy.render('home');assert.match(html,/전체 선택 \(1\)/);assert.match(html,/16:00–17:50 연속/);
 }
 await filter(pair[0]);
 await click('pending-status',JSON.stringify(['b',pair[0],'attendance']));
 await filter(pair[1]);assert.match(academy.render('home'),/연속 · 지각/);
 await filter(pair[0]);await click('pending-status-save');
 const forPeriod=p=>records.find(i=>i.kind==='attendance'&&i.student_id==='b'&&i.body.period===p);
 assert.deepEqual(pair.map(p=>forPeriod(p).status),['late','late']);
 assert.deepEqual(forPeriod(pair[1]).body,{period:pair[1],attitude:'보통',homework_status:'일부'});
 await filter(pair[1]);await click('pending-status',JSON.stringify(['b',pair[1],'attendance']));await click('pending-status-save');
 assert.deepEqual(pair.map(p=>forPeriod(p).status),['absent','absent']);
 await filter('');await click('pending-status',JSON.stringify(['b',pair[0],'attendance']));await click('pending-status-save');
 assert.deepEqual(pair.map(p=>forPeriod(p).status),['present','present']);
 assert.equal(publishes,0);
 await click('period',pair[1]);await click('attendance','b:late');
 assert.deepEqual(pair.map(p=>forPeriod(p).status),['late','late']);
 assert.equal(forPeriod(pair[1]).body.attitude,'보통');
 console.log('PASS: defaults without writes, cycle controls, existing exceptions/content, filtered period scope, partial failure retry, optimistic concurrency, reload persistence and no publication');
}finally{for(const [key,value] of Object.entries(original))if(value===undefined)delete globalThis[key];else globalThis[key]=value;}
