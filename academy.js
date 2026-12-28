import { rosterStatusValues, nextRosterStatus, rosterStatusLabel, pairedPeriods } from './roster-status.js?v=2';
import { createPhotoClassJournal } from './photo-class-journal.js?v=4';
import { homeworkOverview, parentConversation, previousHomework } from './journal-workflow.js?v=1';
import { lessonTime } from './lesson-time.js?v=1';
import { openWeeklyJournal } from './weekly-journal.js?v=2';
import { authPassword } from './auth-password.js?v=1';
// The newest published lesson day remains current until another lesson is published.
export function currentAssignments(items, legacy, studentId, today) {
  const lessons=items.filter(i=>i.kind==='lesson'&&i.status==='published'&&i.student_id===studentId&&i.day<=today).map(i=>({day:i.day,period:i.body.period||'',assignment:i.body.assignment||'없음'}));
  const old=legacy.filter(i=>i.student_id===studentId&&i.lesson_date<=today&&!lessons.some(l=>l.day===i.lesson_date)).map(i=>({day:i.lesson_date,period:i.period||'',assignment:i.assignment||'없음'}));
  const all=[...lessons,...old],latest=all.map(i=>i.day).sort().at(-1);
  return all.filter(i=>i.day===latest);
}
export function makeupDetails(event) {
  if(event?.type!=='보충')return null;
  try { const b=JSON.parse(event.note||'null');return b?.version===1&&Array.isArray(b.studentIds)&&/^\d{2}:\d{2}$/.test(b.start)&&/^\d{2}:\d{2}$/.test(b.end)?b:null; } catch { return null; }
}
export function mergeMakeupSlots(events,day) {
  const slots=new Map();
  for(const event of events){
    const body=makeupDetails(event);if(!body||event.startDate!==day)continue;
    const key=body.start+'|'+body.end;
    if(!slots.has(key))slots.set(key,{start:body.start,end:body.end,studentIds:new Set(),titles:new Set(),sources:[]});
    const slot=slots.get(key);body.studentIds.forEach(id=>slot.studentIds.add(id));slot.titles.add(event.title||'보충');slot.sources.push(event);
  }
  return [...slots.values()].sort((a,b)=>a.start.localeCompare(b.start)||a.end.localeCompare(b.end)).map(slot=>({type:'보충',startDate:day,title:[...slot.titles].join(' · '),sources:slot.sources,note:JSON.stringify({version:1,start:slot.start,end:slot.end,studentIds:[...slot.studentIds]})}));
}
const gradeOrder=['초1','초2','초3','초4','초5','초6','중1','중2','중3','고1','고2','고3'];
function gradeRank(grade) {
  const index=gradeOrder.indexOf(grade);
  return index<0?gradeOrder.length:index;
}
function compareStudents(a,b) {
  return gradeRank(a?.schoolYear)-gradeRank(b?.schoolYear)
    || (a?.name||'').localeCompare(b?.name||'','ko');
}
export function makeupGroups(ids,students) {
  const groups=new Map();
  for(const id of new Set(ids)){const st=students.find(s=>s.id===id);const grade=st?.schoolYear||'학년 미입력';if(!groups.has(grade))groups.set(grade,[]);groups.get(grade).push(st?.name||'삭제된 학생');}
  return [...groups].sort(([a],[b])=>gradeRank(a)-gradeRank(b)).map(([grade,names])=>({grade,names:names.sort((a,b)=>a.localeCompare(b,'ko'))}));
}
export function findLessonReflection(items, studentId, day, period, sourceId='') {
  const list=items.filter(r=>r.kind==='reflection'&&r.student_id===studentId&&r.day===day&&r.status!=='draft');
  const normalize=p=>String(p||'').replace(/[^0-9가-힣a-z]/gi,'');
  return list.find(r=>r.id===sourceId)||list.find(r=>normalize(r.body.period)===normalize(period))||(list.length===1&&(!period||!list[0].body.period)?list[0]:null);
}
export function reflectionLessonBody(body={}) {
  return {material:body.material||'',unit:body.unit||'',pages:body.pages||'',worksheets:body.worksheets||'',
    content:[body.content,body.pages&&'페이지: '+body.pages,body.worksheets&&'학습지·문항 수: '+body.worksheets].filter(Boolean).join('\n'),
    learned:body.learned||'',assignment:body.assignment||'',feeling:body.feeling||''};
}
export function lessonAISource(body) {
  return [['교재',body.material],['단원',body.unit],['공부한 내용',body.content],['오늘 알게 된 것',body.learned],['학생 소감',body.feeling],['관찰 키워드',body.keywords],['출석',({present:'출석',late:'지각',absent:'결석'})[body.attendance]||body.attendance],['과제수행도',body.homework_status],['수업태도',body.attitude],['테스트',body.assessments],['학부모 메시지 초안',body.parent_message]].filter(([,v])=>v).map(([k,v])=>k+': '+v).join('\n');
}
export function journalTime(value) {
  if(!value)return '';
  const time=new Date(value);
  return Number.isNaN(time.getTime())?'':new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(time);
}
export function lessonSessionStatus(isParent, reflection, published) {
  return isParent?(published?'알림장 게시 완료':'알림장 준비 중'):(reflection?.status||'작성 전');
}
export function journalCalendarDays(month) {
  const [year, number]=month.split('-').map(Number);
  const first=new Date(Date.UTC(year,number-1,1));
  const count=Math.ceil((first.getUTCDay()+new Date(Date.UTC(year,number,0)).getUTCDate())/7)*7;
  return Array.from({length:count},(_,index)=>new Date(Date.UTC(year,number-1,1-first.getUTCDay()+index)).toISOString().slice(0,10));
}
export function pendingLessonSessions(sessions, items, legacy, day) {
  const seen=new Set();
  return sessions.filter(session=>{
    const key=JSON.stringify([session.studentId,session.period]);
    if(seen.has(key))return false;seen.add(key);
    return !items.some(i=>i.kind==='lesson'&&i.status==='published'&&i.student_id===session.studentId&&i.day===day&&i.body.period===session.period)
      && !legacy.some(r=>!r.hidden&&!r.isDraft&&r.lessonDate===day&&r.period===session.period&&r.studentIds?.includes(session.studentId));
  });
}
function startMinutes(value) {
  const match=String(value||'').match(/(?:^|\D)(\d{1,2}):?(\d{2})\s*[-~–]/);
  return match?Number(match[1])*60+Number(match[2]):Number.MAX_SAFE_INTEGER;
}
function comparePeriods(a,b) {
  return startMinutes(a)-startMinutes(b)||String(a).localeCompare(String(b),'ko');
}
export function pendingLessonGroups(sessions, teachers=[]) {
  const teacherName=id=>teachers.find(t=>t.id===id)?.name||'미배정';
  const periods=new Map();
  for(const session of sessions){
    const period=session.period||'시간 미입력';
    if(!periods.has(period))periods.set(period,new Map());
    const ids=[...new Set(session.teacherIds||[])].sort((a,b)=>teacherName(a).localeCompare(teacherName(b),'ko'));
    const key=ids.join('|')||'unassigned';
    if(!periods.get(period).has(key))periods.get(period).set(key,{teacherIds:ids,teacherNames:ids.length?ids.map(teacherName):['미배정'],sessions:[]});
    periods.get(period).get(key).sessions.push(session);
  }
  return [...periods].map(([period,groups])=>({period,teacherGroups:[...groups.values()].sort((a,b)=>a.teacherNames.join(' · ').localeCompare(b.teacherNames.join(' · '),'ko'))}))
    .sort((a,b)=>comparePeriods(a.period,b.period));
}
export function compactPendingStudents(sessions, students=[], teachers=[], filters={}) {
  const rows=new Map();
  for(const session of sessions){
    if(filters.period&&session.period!==filters.period)continue;
    if(filters.teacher&&(filters.teacher==='unassigned'?(session.teacherIds||[]).length:!(session.teacherIds||[]).includes(filters.teacher)))continue;
    if(!rows.has(session.studentId))rows.set(session.studentId,{studentId:session.studentId,sessions:[],teacherIds:[]});
    const row=rows.get(session.studentId);
    if(row.sessions.some(s=>s.period===session.period))continue;
    row.sessions.push(session);
    row.teacherIds=[...new Set([...row.teacherIds,...session.teacherIds||[]])];
  }
  const byId=new Map(students.map(student=>[student.id,student]));
  return [...rows.values()].map(row=>{
    row.sessions.sort((a,b)=>comparePeriods(a.period,b.period));
    row.periods=row.sessions.map(session=>session.period);
    return {...row,student:byId.get(row.studentId),teacherNames:row.teacherIds.map(id=>teachers.find(t=>t.id===id)?.name||'미배정')};
  }).sort((a,b)=>startMinutes(a.periods[0])-startMinutes(b.periods[0])
    || compareStudents(a.student,b.student));
}
export function lessonStatusForStudent(data, studentId, existing={}) {
  const value=key=>data[`${key}:${studentId}`]||data[key]||existing[key]||'';
  return {attendance:value('attendance'),homework_status:value('homework_status'),attitude:value('attitude')};
}
// A common write may replace auto-copied student text, but preserves teacher edits.
export function mergeClassLessonBody(common, existing={}, source={}, individual={}) {
  const original=reflectionLessonBody(source), body={...original,...existing};
  const fields=['content','assignment','parent_message','material','unit','course','track','learned','feeling','keywords','student_message','internal_note','assignment_due','pages','worksheets'];
  for(const key of fields){
    if(typeof common[key]!=='string'||!common[key].trim())continue;
    const own=existing[key];
    if(typeof own==='string'&&own.trim()&&own!==original[key])continue;
    body[key]=common[key];
  }
  for(const key of ['content','assignment','parent_message'])if(Object.hasOwn(individual,key))body[key]=individual[key];
  return body;
}
export function completedTaskEntries(items, archives, userId, shared) {
  return items.filter(i=>i.kind==='task'&&i.status==='done'&&(shared?i.audience==='staff':i.assignee_id===userId||i.owner_id===userId)).map(i=>{
    const archive=archives.find(a=>a.task_id===i.id&&a.is_archived);
    const task=archive?.snapshot||i;
    const at=task.body?.completed_at||task.updated_at;
    const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date(at));
    return {task,archive,at,day};
  }).sort((a,b)=>b.at.localeCompare(a.at));
}
// Daily workflow UI. All mutations use permission-checked transactional database RPCs.
export function createAcademy({ db, context, refresh, legacyHome, legacyStudent, notices, holiday=()=>'', escape: h }) {
  let items = [], children = [], points = [], ready = false, problem = '', loadedFor = '', panel = '', busy = false;
  let classTeacher = '';
  let pendingTeacher='',pendingPeriod='',pendingSelection=new Set(),pendingTargets=null;
  const pendingStatusEdits=new Map();
  let pendingStatusMessage='';
  let selected = new Set(), day = date(), period = '', student = '', month = date().slice(0,7), rankMonths=1, rankStart='',rankEnd='', rankings=[];
  let journalDay=date(),journalMonth=date().slice(0,7),reflectionDay=date(),reflectionSessions=[];
  const parentCommentDrafts=new Map();
  let taskArchives=[];
  const taskFormOpen=new Set(); // '＋ 추가'를 눌러 연 할 일 입력칸
  let lessonSessions=[],sessionDay='';
  let draggingTask=null;
  let reflectionSelection=new Set(), reflectionBatch=[];
  let requiredReviews=[],requiredReviewsReady=false;
  let commentReviews=[],commentNotifications=[],commentSearch='',commentFilter='pending',commentsReady=false;
  let draftTimer, loadPromise, batchIds=new Map(), legacyRecords=[], parentAccounts=[], familyLinks=[];
  const requestId=key=>{if(!batchIds.has(key))batchIds.set(key,crypto.randomUUID());return batchIds.get(key);};
  const labels = {todo:'할 일',doing:'진행 중',done:'완료',assigned:'미제출',submitted:'확인 대기',returned:'보완 요청',checked:'검사 완료',draft:'작성 중',approved:'하원 승인',open:'답변 대기',answering:'답변 중',answered:'답변 완료',resolved:'해결',published:'게시 완료'};
  function date(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date());}
  const c=()=>context(), staff=()=>['admin','deputy','teacher','assistant'].includes(c().session?.role), admin=()=>['admin','deputy'].includes(c().session?.role), parent=()=>c().session?.role==='parent';
  const photoClass=createPhotoClassJournal({db,context,refresh,escape:h,close:()=>{panel='';refresh();},onSaved:load});
  const uid=()=>c().session?.id;
  const allStudents=()=> staff()?c().state.students.filter(s=>s.active&&s.status!=='삭제'):children;
  const name=id=>allStudents().find(x=>x.id===id)?.name||'학생';
  const teacher=id=>c().state.teachers.find(x=>x.id===id)?.name||'미배정';
  const rows=kind=>items.filter(i=>i.kind===kind);
  const current=()=>student||allStudents()[0]?.id||uid();
  const badge=s=>`<span class="ac-badge ac-${h(s)}">${h(labels[s]||s)}</span>`;
  const btn=(text,action,id='',cl='')=>`<button type="button" class="${cl}" data-ac="${action}" data-id="${h(id)}">${text}</button>`;
  const input=(label,key,value='',type='text')=>`<label>${label}<input name="${key}" type="${type}" value="${h(value??'')}" /></label>`;
  const area=(label,key,value='',placeholder='')=>`<label>${label}<textarea name="${key}" rows="3" placeholder="${h(placeholder)}">${h(value??'')}</textarea></label>`;
  const opts=(list,value)=>list.map(([id,n])=>`<option value="${h(id)}" ${String(value)===String(id)?'selected':''}>${h(n)}</option>`).join('');
  const select=(label,key,list,value)=>`<label>${label}<select name="${key}">${opts(list,value)}</select></label>`;
  const studentSelect=(id=current())=>select('학생','student_id',allStudents().map(s=>[s.id,s.name]),id);
  const empty=t=>`<p class="ac-empty">${t}</p>`;
  const toolbar=(title,desc,actions='')=>`<div class="ac-title"><div><h2>${title}</h2><p>${desc}</p></div><div class="toolbar">${actions}</div></div>`;
  const statusNotice=()=>problem?`<div class="ac-setup" role="status">${h(problem)} ${btn('다시 연결','reload')}</div>`:'';
  const routeBtn=(title,desc,route)=>`<button class="ac-shortcut" data-route="${route}"><strong>${title}</strong><span>${desc}</span><b>→</b></button>`;
  const chips=()=> allStudents().length>1?`<div class="ac-children">${allStudents().map(s=>`<button data-ac="child" data-id="${s.id}" class="${current()===s.id?'primary':''}">${h(s.name)}</button>`).join('')}</div>`:'';
  const filesHtml=list=>(list||[]).map((p,i)=>btn(`사진·첨부 ${i+1}`,'file',p)).join(' ');
  function form(title,kind,fields,id='',buttons=''){
    return `<div class="ac-overlay"><section class="ac-dialog ${['assessment-batch','reflection-batch'].includes(kind)?'ac-assessment-dialog':kind==='reflection'?'ac-reflection-dialog':kind==='lesson'?'ac-lesson-dialog':''}" role="dialog" aria-modal="true" aria-label="${h(title)}"><form data-ac-form="${kind}" data-id="${h(id)}"><div class="between"><h2>${title}</h2>${btn('닫기','close')}</div><div class="stack">${fields}</div><p class="ac-form-status" role="status"></p><div class="form-actions">${buttons||'<button class="primary" type="submit">저장</button>'}</div></form></section></div>`;
  }
  async function readAll(table,order){let data=[];for(let offset=0;;offset+=1000){const page=await db.from(table).select('*').order(order,{ascending:false}).range(offset,offset+999);if(page.error)return page;data.push(...page.data);if(page.data.length<1000)return {data,error:null};}}
  async function load(){
    if(!uid())return;
    if(loadPromise)return loadPromise;
    loadPromise=(async()=>{
      const result=await readAll('academy_items','day');
      if(result.error){ready=false;problem='새 기능의 서버 연결이 필요합니다. 기존 학습기록은 계속 사용할 수 있습니다.';return;}
      items=result.data;
      const requestedDay=staff()?day:date();
      const sessions=await db.rpc('academy_lesson_sessions',{p_day:requestedDay});
      if(sessions.error)throw new Error('수업·보충 연결 정보를 불러오지 못했습니다. 다시 연결해주세요.');
      lessonSessions=(sessions.data||[]).map(r=>({studentId:r.student_id,period:r.period,lessonType:r.lesson_type,teacherIds:r.teacher_ids||[]}));sessionDay=requestedDay;
      const [ch,pt]=await Promise.all([db.rpc('academy_children'),readAll('academy_points','earned_at')]);
      if(ch.error||pt.error)throw new Error('가족·점수 정보를 불러오지 못했습니다.');
      children=ch.data||[];points=pt.data||[];
      if(staff()){
        const required=await readAll('academy_required_reviews','updated_at');requiredReviewsReady=!required.error;requiredReviews=required.data||[];
        if(required.error)problem='알림 확인 상태를 연결하지 못했습니다. 알림을 숨기지 않고 유지합니다.';
        const ev=await readAll('academic_events','start_date');if(ev.error)throw new Error('캘린더 일정을 불러오지 못했습니다.');
        c().state.academicEvents=ev.data.map(r=>({id:r.id,title:r.title,startDate:r.start_date,endDate:r.end_date,type:r.type,visibility:r.visibility,note:r.note||''}));
        const archives=await readAll('academy_task_archives','archived_at');if(archives.error)throw new Error('완료 업무 보관 기능의 서버 연결을 확인해주세요.');taskArchives=archives.data||[];
        const [reviews,notifications]=await Promise.all([readAll('academy_comment_reviews','updated_at'),admin()?readAll('academy_comment_notifications','created_at'):Promise.resolve({data:[]})]);
        commentsReady=!reviews.error&&!notifications.error;commentReviews=reviews.data||[];commentNotifications=notifications.data||[];
      }
      if(admin()){const [ps,links]=await Promise.all([db.from('profiles').select('id,name,login_id').eq('role','parent'),db.from('parent_students').select('*')]);parentAccounts=ps.data||[];familyLinks=links.data||[];}
      if(!staff()){const legacy=await db.rpc('academy_legacy_records');legacyRecords=legacy.data||[];}
      ready=true;problem=staff()&&!requiredReviewsReady?'알림 확인 상태 서버 연결이 필요합니다. 알림은 처리 전까지 유지됩니다.':'';loadedFor=uid();
    })().catch(e=>{problem=e.message;ready=false;}).finally(()=>{loadPromise=null;loadedFor=uid();});
    return loadPromise;
  }
  async function save(obj){
    if(!ready)throw new Error('서버 연결 후 저장할 수 있습니다.');
    const old=items.find(i=>i.id===obj.id);
    const {data,error}=await db.rpc('academy_save',{p_item:{...old,...obj,id:obj.id||crypto.randomUUID()},p_expected:old?.updated_at||null});
    if(error)throw new Error(error.message);
    items=items.filter(i=>i.id!==data.id).concat(data);return data;
  }
  async function upload(formEl){
    const files=[...formEl.querySelector('[type=file]')?.files||[]];const uploaded=[];
    if(files.length>10)throw new Error('한 번에 10개까지 첨부할 수 있습니다.');
    for(const f of files){
      if(f.size>10*1024*1024)throw new Error('파일은 각각 10MB 이하여야 합니다.');
      const ext=f.name.split('.').pop().toLowerCase();if(!['jpg','jpeg','png','webp','heic','heif','pdf'].includes(ext))throw new Error('사진 또는 PDF만 첨부해주세요.');
      const path=`${uid()}/${crypto.randomUUID()}.${ext}`;const {error}=await db.storage.from('academy-private').upload(path,f);
      if(error)throw new Error(error.message);uploaded.push(path);
    }return uploaded;
  }
  const fileInput=()=>'<label>사진·안내문 첨부<input name="files" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf" multiple /><small>최대 10개 · 파일당 10MB</small></label>';
  const taskDrafts = {};
  function quickTask(shared){
    const d=taskDrafts[String(shared)]||{};
    return `<form class="ac-quick-task" data-ac-form="task" data-shared="${shared}"><div class="ac-quick-row"><textarea name="titles" rows="1" aria-label="할 일" placeholder="할 일 입력 · Enter로 추가, Shift+Enter로 다음 할 일">${h(d.titles||'')}</textarea>${select('우선순위','priority',[['normal','보통'],['high','중요'],['urgent','긴급'],['low','낮음']],d.priority||'normal')}${input('마감일','due',d.due||'','date')}${shared&&admin()?select('담당 직원','assignee',c().state.teachers.filter(t=>t.active).map(t=>[t.id,t.name]),d.assignee||uid()):`<input name="assignee" type="hidden" value="${uid()}"/>`}<button type="submit" class="primary">추가</button></div><input name="shared" type="hidden" value="${shared}"/><details class="ac-task-options"><summary>추가 설정</summary><div class="ac-quick-row">${input('프로젝트','project',d.project||'')}${select('반복','repeat',[['none','반복 없음'],['daily','매일 (휴원일 제외)'],['weekly','매주 같은 요일'],['monthly','매월 같은 날짜']],d.repeat||'none')}${input('반복 종료일','repeat_end',d.repeat_end||'','date')}</div></details><p class="ac-form-status" role="status"></p></form>`;
  }
  const archivedTask=id=>taskArchives.some(a=>a.task_id===id&&a.is_archived);
  const canArchive=i=>admin()||(i.owner_id===uid()&&i.audience==='private');
  function taskHistory(shared){
    const list=completedTaskEntries(items,taskArchives,uid(),shared);
    const days=[...new Set(list.map(e=>e.day))];
    return form(shared?'함께 한 업무 기록':'내 업무 기록','readonly',`<p class="muted">완료한 업무가 날짜별로 자동 기록됩니다. 다시 진행하면 완료 목록에서 빠집니다.</p>${days.map(day=>`<section class="ac-task-history-day"><h3>${h(day)} <small>${list.filter(e=>e.day===day).length}건</small></h3>${list.filter(e=>e.day===day).map(({task:i,archive,at})=>`<article class="home-notice"><strong>${h(i.title)}</strong><p class="muted small">${h(teacher(i.assignee_id))} · ${h(journalTime(at))}${archive?' · 보관됨':''}</p>${archive&&canArchive(i)?btn('완료 칸으로 복원','task-restore',i.id):''}</article>`).join('')}</section>`).join('')||empty('아직 완료한 업무가 없습니다.')}`,'',btn('닫기','close'));
  }
  function taskArrow(task,action,target,arrow){
    return `<button type="button" class="ac-task-arrow" data-ac="${action}" data-id="${h(task.id)}" title="${labels[target]}으로 이동" aria-label="${h(task.title)}: ${labels[target]}으로 이동">${arrow}</button>`;
  }
  async function moveTask(id,target){
    const task=items.find(i=>i.id===id&&i.kind==='task');
    if(!staff()||!task||archivedTask(id)||!['todo','doing','done'].includes(target))throw new Error('이동할 수 없는 업무입니다.');
    if(task.status===target)return;
    await save({...task,status:target,body:{...task.body,completed_at:target==='done'?new Date().toISOString():null}});
  }
  function taskBoard(shared=false){
    const list=rows('task').filter(i=>!archivedTask(i.id)).filter(i=>(shared?i.audience==='staff':i.assignee_id===uid()||i.owner_id===uid()) && (i.day<=date()||i.status==='doing')).sort((a,b)=>(a.body.urgent?-1:({high:0,normal:1,low:2}[a.body.priority]??1))-(b.body.urgent?-1:({high:0,normal:1,low:2}[b.body.priority]??1))||(a.due_at||'z').localeCompare(b.due_at||'z'));
    const key=String(shared),open=taskFormOpen.has(key)||!!taskDrafts[key]?.titles;
    // 할 일 칸은 항상, 진행 중·완료 칸은 업무가 있을 때만 보여줍니다.
    const columns=['todo','doing','done'].filter(st=>st==='todo'||list.some(i=>i.status===st));
    return `<div class="between"><h3>${shared?'함께 할 일':admin()?'원장 할 일':'내가 할 일'}</h3><div class="toolbar ac-task-tools">${btn(open?'닫기':'＋ 추가','task-add-toggle',key,open?'':'primary')}${btn('날짜별 업무 기록','task-history',key)}</div></div>${open?quickTask(shared):''}<div class="ac-board ac-board-${columns.length}" data-task-board="${shared?'shared':'personal'}">${columns.map(st=>`<section data-task-status="${st}" aria-label="${labels[st]} 업무 칸"><h4>${labels[st]} <span>${list.filter(i=>i.status===st).length}</span></h4>${list.filter(i=>i.status===st).map(i=>`<article class="ac-task" draggable="true" data-task-id="${h(i.id)}" title="끌어서 다른 칸으로 옮기세요"><div class="ac-task-main"><strong>${h(i.title)}</strong><span class="ac-task-meta">${h(teacher(i.assignee_id))}${i.body.project?' · '+h(i.body.project):''} · <span class="ac-priority ${i.body.urgent?'urgent':i.body.priority||'normal'}">${i.body.urgent?'긴급':({high:'중요',normal:'보통',low:'낮음'}[i.body.priority]||'보통')}</span>${i.due_at?` · <span class="${i.status!=='done'&&i.due_at<new Date().toISOString()?'ac-overdue':''}">${h(i.due_at.slice(5,10).replace('-','/'))} 마감</span>`:''}</span></div><div class="ac-task-actions">${st!=='done'?btn('완료 ✓','task-complete',i.id):''}${st!=='todo'?taskArrow(i,'task-back',st==='done'?'doing':'todo','←'):''}${st!=='done'?taskArrow(i,'task-next',st==='todo'?'doing':'done','→'):canArchive(i)?btn('확인·보관','task-archive',i.id):'<small>관리자 확인 대기</small>'}</div></article>`).join('')||empty('등록된 업무가 없습니다.')}</section>`).join('')}</div>`;
  }
  function makeupOn(d){return mergeMakeupSlots(c().state.academicEvents,d);}
  function makeupCopy(event){const b=makeupDetails(event);return `<span class="ac-makeup-time">${h(b.start)}–${h(b.end)} ${h(event.title)}</span>`+makeupGroups(b.studentIds,c().state.students).map(g=>`<span class="ac-makeup-names"><b>${h(g.grade)}</b> ${g.names.map(h).join(' · ')}</span>`).join('');}
  function makeupForm(event){
    const b=makeupDetails(event)||{start:'10:00',end:'13:00',studentIds:[]};
    const students=allStudents();const grades=[...new Set(students.map(s=>s.schoolYear).filter(Boolean))];
    return form(event?'보충 일정 수정':'보충 일정 등록','makeup',input('날짜','day',event?.startDate||day,'date')+input('표시 이름','title',event?.title||'보충')+`<div class="toolbar">${['10:00|13:00','14:00|17:00','18:00|21:00'].map(t=>btn(t.replace('|','–'),'makeup-preset',t)).join('')}</div><div class="grid two">`+input('시작','start',b.start,'time')+input('종료','end',b.end,'time')+`</div><div class="toolbar"><input data-makeup-search placeholder="학생 이름 검색" aria-label="보충 학생 이름 검색"/><select data-makeup-grade aria-label="보충 학생 학년 필터">${opts([['','학년 전체'],...grades.map(g=>[g,g])],'')}</select>${btn('현재 목록 전체 선택','makeup-select')}${btn('선택 해제','makeup-clear')}</div><p data-makeup-count>${b.studentIds.length}명 선택</p><div class="ac-makeup-picker">${students.map(st=>`<label data-makeup-option data-name="${h(st.name)}" data-grade="${h(st.schoolYear||'')}"><input type="checkbox" name="makeupStudent" value="${h(st.id)}" ${b.studentIds.includes(st.id)?'checked':''}/><span>${h(st.name)} <small>${h(st.schoolYear||'')}</small></span></label>`).join('')}</div>`,event?.id||'');
  }
  function updateMakeupPicker(f){
    const q=f.querySelector('[data-makeup-search]').value.trim(),grade=f.querySelector('[data-makeup-grade]').value;
    f.querySelectorAll('[data-makeup-option]').forEach(el=>{el.hidden=!!((q&&!el.dataset.name.includes(q))||(grade&&el.dataset.grade!==grade));});
    f.querySelector('[data-makeup-count]').textContent=f.querySelectorAll('[name="makeupStudent"]:checked').length+'명 선택';
  }
  function calendar(){
    const [y,m]=month.split('-').map(Number);const start=new Date(y,m-1,1).getDay();const count=new Date(y,m,0).getDate();
    const due=rows('task').filter(i=>i.status!=='done'&&(admin()||i.assignee_id===uid()||i.owner_id===uid()));
    const events=rows('school_event').filter(i=>i.status==='approved');
    const entries=d=>[...(holiday(d)?[{t:holiday(d),kind:'공휴일'}]:[]),...due.filter(i=>i.due_at?.slice(0,10)===d).map(i=>({t:i.title,kind:'업무',taskId:i.id,taskStatus:i.status})),...events.filter(i=>i.day===d).map(i=>({t:i.title,kind:'학교'})),...c().state.academicEvents.filter(i=>i.type!=='보충'&&i.type!=='보충취소'&&i.startDate<=d&&i.endDate>=d).map(i=>({t:i.title,kind:'학원'})),...c().state.students.filter(i=>i.birthday4===d.slice(5).replace('-','')).map(i=>({t:i.name+' 생일',kind:'생일'}))];
    return `<section class="panel ac-calendar"><div class="between"><h3>일정과 마감일</h3><div class="toolbar">${admin()?btn('보충 등록','makeup-new'):''}${btn('‹','prev-month')}<strong>${month}</strong>${btn('›','next-month')}</div></div><div class="ac-week">${['일','월','화','수','목','금','토'].map((t,i)=>`<span class="${i===0?'ac-sunday':i===6?'ac-saturday':''}">${t}</span>`).join('')}</div><div class="ac-days">${Array.from({length:Math.ceil((start+count)/7)*7},(_,k)=>{const cell=new Date(y,m-1,1-start+k);const d=`${cell.getFullYear()}-${String(cell.getMonth()+1).padStart(2,'0')}-${String(cell.getDate()).padStart(2,'0')}`,es=entries(d);const closed=c().state.academicEvents.filter(e=>['휴원','학원 방학','재량휴업일'].includes(e.type)&&e.startDate<=d&&e.endDate>=d);const red=cell.getDay()===0||holiday(d)||c().state.academicEvents.some(e=>e.type==='공휴일'&&e.startDate<=d&&e.endDate>=d);return `<button data-ac="day" data-id="${d}" aria-label="${d}" class="${d===day?'selected':''} ${d.slice(0,7)!==month?'ac-outside-month':''} ${red?'ac-sunday':closed.length?'ac-academy-closed':cell.getDay()===6?'ac-saturday':''}"><b>${cell.getDate()}</b>${closed.map(e=>`<small class="ac-closure-label">${h(e.title)}</small>`).join('')}${es.filter(e=>!closed.some(x=>x.title===e.t)).slice(0,2).map(e=>`<small>${e.kind==='생일'?'🎂 '+h(e.t.replace(/ 생일$/,'')):h(e.kind)+' · '+h(e.t)}</small>`).join('')}${es.length>2?`<small>+${es.length-2}개</small>`:''}${makeupOn(d).map(event=>`<span class="ac-makeup-cell">${makeupCopy(event)}</span>`).join('')}</button>`}).join('')}</div><div class="ac-day-list"><div class="between"><strong>${day}</strong>${admin()?btn('이 날짜에 보충 등록','makeup-new'):''}</div>${makeupOn(day).map(event=>`<div class="ac-makeup-detail">${makeupCopy(event)}${admin()?event.sources.map(source=>`<div class="ac-makeup-source">${event.sources.length>1?`<small>${makeupDetails(source).studentIds.map(id=>h(name(id))).join(' · ')}</small>`:''}${btn('수정','makeup-edit',source.id)}${btn('보충 취소','makeup-cancel',source.id)}</div>`).join(''):''}</div>`).join('')}${entries(day).map(e=>`<p>${e.kind==='생일'?'🎂 ':badge(e.kind)+' '}${h(e.t)}${e.taskId?` ${badge(e.taskStatus)} ${e.taskStatus!=='todo'?btn('←','task-back',e.taskId):''}${e.taskStatus!=='done'?btn('→','task-next',e.taskId):''}`:''}</p>`).join('')||(makeupOn(day).length?'':empty('등록된 일정이 없습니다.'))}</div></section>`;
  }
  function visibleReflections(){
    return rows('reflection').filter(r=>admin()||String(r.body.period||'').startsWith('보충 ')||c().state.schedules.some(s=>s.studentId===r.student_id&&s.teacherIds?.includes(uid())))
      .sort((a,b)=>b.day.localeCompare(a.day)||String(b.updated_at).localeCompare(String(a.updated_at)));
  }
  function reflectionText(r){
    const b=r.body||{};
    return [['교재·단원',[b.material,b.unit].filter(Boolean).join(' · ')],['페이지·문항',[b.pages,b.worksheets].filter(Boolean).join(' · ')],['공부한 내용',b.content],['알게 된 것',b.learned],['과제',b.assignment],['느낀 점',b.feeling],['피드백',b.feedback]].filter(([,v])=>v).map(([k,v])=>`<p><b>${k}</b> ${h(v)}</p>`).join('')||'<p class="muted">작성된 내용이 없습니다.</p>';
  }
  function pendingRows(){
    const available=pendingLessonSessions(lessonStudents(),items,c().state.records||[],day);
    const list=compactPendingStudents(available,c().state.students,c().state.teachers,{teacher:pendingTeacher,period:pendingPeriod});
    for(const row of list){
      row.attendancePeriods=new Map(row.periods.map(p=>[p,pairedPeriods(available,row.studentId,p)]));
    }
    return list;
  }
  const statusKey=(id,p,d=day)=>JSON.stringify([d,id,p]);
  function pendingStatusValues(id,p,d=day){
    const draft=rows('lesson_draft').find(i=>i.student_id===id&&i.day===d&&i.body.period===p);
    const attendance=rows('attendance').find(i=>i.student_id===id&&i.day===d&&i.body.period===p);
    return {...rosterStatusValues(draft?.body,attendance),...pendingStatusEdits.get(statusKey(id,p,d))};
  }
  function pairLabel(periods){
    return lessonTime(periods[0]).slice(0,5)+'–'+lessonTime(periods[1]).slice(-5)+' 연속';
  }
  function updatePending(id,p,key,value){
    const k=statusKey(id,p);
    pendingStatusEdits.set(k,{...pendingStatusEdits.get(k),[key]:value});
  }
  async function saveAttendanceOnly(id,p,d,status){
    const old=rows('attendance').find(i=>i.student_id===id&&i.day===d&&i.body.period===p);
    if(old?.status!==status)await save({...old,id:old?.id||requestId('attendance:'+id+':'+d+':'+p),kind:'attendance',student_id:id,day:d,status,body:{...old?.body,period:p}});
    const draft=rows('lesson_draft').find(i=>i.student_id===id&&i.day===d&&i.body.period===p&&i.status==='draft');
    if(draft&&draft.body.attendance!==status)await save({...draft,body:{...draft.body,attendance:status}});
    const k=statusKey(id,p,d),edit=pendingStatusEdits.get(k);
    if(edit){
      delete edit.attendance;
      if(!Object.keys(edit).length)pendingStatusEdits.delete(k);
    }
  }
  function pendingStatusControls(row){return '<div class="ac-roster-statuses">'+row.sessions.map(session=>{
    const values=pendingStatusValues(row.studentId,session.period),changed=pendingStatusEdits.has(statusKey(row.studentId,session.period));
    const linked=row.attendancePeriods.get(session.period);
    const paired=linked.length===2;
    const hideAttendance=paired&&row.periods.includes(linked[0])&&session.period===linked[1];
    const mixed=paired&&linked.some(p=>pendingStatusValues(row.studentId,p).attendance!==values.attendance);
    return '<div class="ac-roster-status-line">'+(row.sessions.length>1?'<small>'+h(lessonTime(session.period))+'</small>':'')+Object.entries(values).map(([key,value])=>{
      if(key==='attendance'&&hideAttendance)return '';
      const joint=key==='attendance'&&paired;
      const label=joint?pairLabel(linked)+' · '+(mixed?'출결 다름':rosterStatusLabel(key,value)):rosterStatusLabel(key,value);
      const normal=!(joint&&mixed)&&value===({attendance:'present',homework_status:'완료',attitude:'좋음'})[key];
      return '<button type="button" class="ac-roster-status '+(normal?'is-normal':value===({attendance:'late',homework_status:'일부',attitude:'보통'})[key]?'is-middle':'is-bad')+'" data-ac="pending-status" data-id="'+h(JSON.stringify([row.studentId,session.period,key]))+'" aria-label="'+h(name(row.studentId)+' '+lessonTime(session.period)+' '+label+' · 눌러 변경')+'">'+h(label)+'</button>';
    }).join('')+(changed?'<small class="ac-roster-unsaved" title="변경됨 · 저장 전" aria-label="변경됨 · 저장 전">●</small>':'')+'</div>';
  }).join('')+'</div>';}
  async function savePendingStatusRows(){
    if(!staff())return;
    const targets=pendingRows().flatMap(row=>{
      const id=row.studentId;
      const result=row.periods.map(p=>({id,period:p,values:pendingStatusValues(id,p)}));
      // 한 교시만 검색했을 때도 출결만 연결하고 다른 교시의 과제·태도는 건드리지 않는다.
      for(const [p,linked] of row.attendancePeriods){
        const partner=linked.find(other=>!row.periods.includes(other));
        if(!partner)continue;
        const status=pendingStatusValues(id,p).attendance;
        if(status===pendingStatusValues(id,partner).attendance)
          result.push({id,period:partner,values:{attendance:status},attendanceOnly:true});
      }
      return result;
    });
    if(!targets.length)return;
    const forDay=day,forUser=uid();busy=true;pendingStatusMessage='상태를 저장하는 중…';refresh();let done=0;const errors=[];
    try{for(const target of targets){
      if(uid()!==forUser)break;
      const {id,period:p,values}=target,key=statusKey(id,p,forDay);
      try{
        if(target.attendanceOnly){await saveAttendanceOnly(id,p,forDay,values.attendance);done++;continue;}
        const existing=rows('attendance').find(i=>i.student_id===id&&i.day===forDay&&i.body.period===p);
        await save({...existing,id:existing?.id||requestId('attendance:'+id+':'+forDay+':'+p),kind:'attendance',student_id:id,day:forDay,status:values.attendance,body:{...existing?.body,period:p,attitude:values.attitude,homework_status:values.homework_status}});
        const draft=rows('lesson_draft').find(i=>i.student_id===id&&i.day===forDay&&i.body.period===p&&i.status==='draft');
        if(draft)await save({...draft,body:{...draft.body,...values}});
        pendingStatusEdits.delete(key);done++;
      }catch(err){pendingStatusEdits.set(key,{...pendingStatusEdits.get(key),...values});errors.push(name(id)+': '+err.message);}
    }
    if(uid()===forUser)pendingStatusMessage=done+'건 상태 저장 완료'+(errors.length?' · 실패 '+errors.length+'건: '+errors.join(' / '):' · 알림장 게시는 별도입니다.');
    }finally{busy=false;refresh();}
  }
  function openPendingSelection(ids){
    const chosen=pendingRows().filter(row=>ids.has(row.studentId));
    if(!chosen.length)throw new Error('학생을 한 명 이상 선택해주세요.');
    batchIds.clear();pendingTargets=chosen.flatMap(row=>row.sessions.map(s=>({studentId:s.studentId,period:s.period})));
    selected=new Set(chosen.map(row=>row.studentId));period=pendingTargets[0].period;
    const target=pendingTargets[0],draft=pendingTargets.length===1?rows('lesson_draft').find(x=>x.student_id===target.studentId&&x.day===day&&x.body.period===target.period&&x.status==='draft'):null;
    panel=lessonForm(draft);
  }
  function pendingLessonQueue(){
    if(!staff())return '';
    const sessions=pendingLessonSessions(lessonStudents(),items,c().state.records||[],day),list=pendingRows();
    const teacherIds=[...new Set(sessions.flatMap(s=>s.teacherIds||[]))];
    const periods=[...new Set(sessions.map(s=>s.period))].sort(comparePeriods);
    return `<section class="panel ac-pending-lessons ac-pending-compact"><div class="between"><h3>📝 알림장 작성할 학생 <span class="badge">${new Set(sessions.map(s=>s.studentId)).size}명</span></h3><small>${h(day)}</small></div><div class="ac-pending-tools">${['admin','deputy','teacher'].includes(c().session?.role)?btn('📷 종이 일지 사진','photo-class'):''}<select data-pending-teacher aria-label="담당 선생님 선택">${opts([['','선생님 전체'],...teacherIds.map(id=>[id,teacher(id)]),['unassigned','담당 미배정']],pendingTeacher)}</select><select data-pending-period aria-label="수업시간 선택">${opts([['','시간 전체'],...periods.map(p=>[p,lessonTime(p)])],pendingPeriod)}</select>${btn(`전체 선택 (${list.length})`,'pending-select-all')}${pendingSelection.size?btn('선택 해제','pending-select-clear'):''}<button type="button" class="primary" data-ac="pending-selected-lesson" ${pendingSelection.size?'':'disabled'}>선택한 ${pendingSelection.size}명 일괄 작성</button></div><div class="ac-roster-status-toolbar"><small>기본: 출석 · 과제 완료 · 집중 좋음 / 누르면 변경</small><button type="button" data-ac="pending-status-save" class="primary" ${busy||!list.length?'disabled':''}>표시된 ${list.length}명 상태 저장</button></div><p class="ac-roster-save-status" role="status">${h(pendingStatusMessage||'확인 후 상태 저장을 눌러주세요.')}</p><div class="ac-pending-roster">${list.map(row=>{
      const checked=pendingSelection.has(row.studentId),draft=rows('lesson_draft').some(i=>i.student_id===row.studentId&&i.day===day&&row.periods.includes(i.body.period));
      return `<div class="ac-pending-row ${checked?'is-selected':''}"><div class="ac-pending-name"><input type="checkbox" data-pending-select="${h(row.studentId)}" aria-label="${h(name(row.studentId))} 선택" ${checked?'checked':''}/>${studentLink(row.studentId)}<small>${h(row.student?.schoolYear||'')}</small></div><div class="ac-pending-meta"><span class="ac-pending-period">${row.periods.map(p=>h(lessonTime(p))).join(' · ')}</span><small class="ac-pending-owner">${h(row.teacherNames.join(' · ')||'미배정')}</small></div>${pendingStatusControls(row)}${btn(draft?'이어서':'작성','pending-student-lesson',row.studentId,'ac-pending-write')}</div>`;
    }).join('')||empty(sessions.length?'필터에 맞는 학생이 없습니다.':'배정된 수업 중 작성할 알림장이 없습니다.')}</div></section>`;
  }
  // 이 학생 기록으로 만든 일지가 이미 게시됐는지 (게시된 기록은 일괄 작성 대상에서 제외)
  function reflectionPublished(r){return rows('lesson_draft').some(x=>x.student_id===r.student_id&&x.body.reflection_id===r.id&&x.status!=='draft');}
  // 학생 기록이 하원 승인됐거나 이 기록으로 만든 알림장이 발행되면 학생은 더 이상 고칠 수 없음
  function reflectionLocked(r){return r.status==='approved'||rows('lesson').some(l=>l.status==='published'&&l.body.reflection_id===r.id);}
  function reflectionQueue(){
    if(!staff())return '';
    const all=visibleReflections(),list=all.filter(r=>!reflectionPublished(r)),done=all.filter(reflectionPublished);
    const card=(r,published)=>`<article class="ac-reflection-card ${published?'ac-reflection-done':''}"><div class="between"><label><input type="checkbox" data-reflection-select="${h(r.id)}" aria-label="${h(name(r.student_id)+' '+r.day+' '+(r.body.period||'')+' 수업기록 선택')}" ${reflectionSelection.has(r.id)&&!published?'checked':''} ${r.status==='draft'||r.status==='returned'||published?'disabled':''}/></label>${studentLink(r.student_id)}${published?'<span class="badge good">일지 게시됨</span>':badge(r.status)}</div><small>${h(r.day)} · ${h(lessonTime(r.body.period||'시간 미입력'))}</small><div class="ac-reflection-copy">${reflectionText(r)}</div><div class="toolbar">${returnButton(r)}${btn('문구 수정','reflection-review',r.id)}${btn('피드백·하원 확인','reflection-review',r.id)}${r.status!=='draft'&&r.status!=='returned'?btn(published?'게시된 일지 수정':'일지 작성','reflection-lesson',r.id):''}</div></article>`;
    return `<section class="panel ac-reflection-board"><div class="between"><h3>학생 수업기록 · 일지 연결</h3>${btn('새로고침','reload')}</div><div class="toolbar ac-reflection-tools"><span>${list.filter(r=>reflectionSelection.has(r.id)).length}건 선택</span>${btn('제출내용 전체 선택','reflections-all')}${btn('선택 해제','reflections-clear')}${btn('선택 내용으로 일괄 일지 작성','reflections-batch','','primary')}</div><div class="ac-reflection-grid">${list.map(r=>card(r,false)).join('')||empty(done.length?'일지를 기다리는 학생 수업기록이 없습니다.':'아직 저장된 학생 수업기록이 없습니다.')}</div>${done.length?`<details class="ac-reflection-done-list"><summary>일지 게시 완료 ${done.length}건 보기</summary><div class="ac-reflection-grid">${done.map(r=>card(r,true)).join('')}</div></details>`:''}</section>`;
  }
  function reflectionBatchForm(){
    return form('선택한 학생 수업기록으로 일괄 일지 작성','reflection-batch',`<p class="muted small">날짜·수업 시간과 학생별 원문을 각각 연결합니다. 저장 후 일지를 검토하고 게시할 수 있습니다.</p><div class="ac-reflection-batch-grid">${reflectionBatch.map(id=>{
      const r=items.find(x=>x.id===id), old=rows('lesson_draft').find(x=>x.body.reflection_id===id&&x.student_id===r.student_id&&x.status==='draft');
      const b={...reflectionLessonBody(r.body),...old?.body};
      return `<section class="ac-reflection-card"><strong>${h(name(r.student_id))} · ${h(r.day)} · ${h(r.body.period||'')}</strong><div class="ac-reflection-copy">${reflectionText(r)}</div>`+area('선생님 관찰 키워드','keywords:'+id,b.keywords)+area('학부모님께 (직접 수정 가능)','parent_message:'+id,b.parent_message)+`</section>`;
    }).join('')}</div>`,'','<button type="submit" name="intent" value="draft" class="primary">학생별 일지 초안 일괄 저장</button><button type="submit" name="intent" value="ai-draft">AI 문장 작성 후 초안 일괄 저장</button>');
  }
  function home(){
    if(parent())return `${notices()}${statusNotice()}${chips()}${parentLearningSummary()}`;
    return `${notices()}${statusNotice()}${parent()?`<div class="ac-shortcuts">${routeBtn('자녀 알림장','학습 현황과 선생님 소통','academy_learning')}</div>`:''}${staff()?`${pendingLessonQueue()}${reflectionQueue()}<section class="panel">${taskBoard()}</section>${admin()?`<details class="panel"><summary>함께 할 일 · 직원별 업무 배정</summary>${taskBoard(true)}</details>`:''}${calendar()}<div class="ac-footer">${btn('학교 일정 확인','school-events')}${admin()?btn('가족 연결 · 앱 초대','families'):''}<button data-route="admin" ${!admin()?'hidden':''}>기존 학생·시간표 관리</button><button data-route="teacher">기존 수업기록</button></div>`:`${chips()}${learningSummary()}${!parent()?btn('학교 일정 올리기','school-event'):''}`}`;
  }
  function lessonStudents(){
    return sessionDay===day?lessonSessions.filter(s=>admin()||s.teacherIds.includes(uid())||s.lessonType==='보충'):[];
  }
  function classLessonStudents(){
    return lessonStudents().filter(s=>!admin()||!classTeacher||s.teacherIds.includes(classTeacher));
  }
  function classTeacherFilter(){
    if(!admin())return '';
    const teachers=c().state.teachers.filter(t=>t.active!==false);
    if(classTeacher&&!teachers.some(t=>t.id===classTeacher)){classTeacher='';selected.clear();}
    return `<div class="toolbar ac-class-teacher"><label>강사 <select data-ac-class-teacher aria-label="오늘 수업 강사 선택"><option value="">전체 강사</option>${teachers.map(t=>`<option value="${h(t.id)}" ${classTeacher===t.id?'selected':''}>${h(t.name)}</option>`).join('')}</select></label></div>`;
  }
  function studentSessionList(){return sessionDay===date()?lessonSessions.filter(s=>s.studentId===current()):[];}
  function studentSessionsPanel(){
    const list=studentSessionList();
    if(!list.length)return ''; // 배정된 수업이 없으면 카드 자체를 숨김
    return `<section class="panel"><h3>오늘의 수업</h3>${list.map(s=>{const own=rows('reflection').find(r=>r.student_id===current()&&r.day===date()&&r.body.period===s.period);return `<div class="ac-line"><span><strong>${h(s.period.replace(/보충/g,'수업'))}</strong>${badge(lessonSessionStatus(parent(),own,rows('lesson').some(i=>i.student_id===current()&&i.day===date()&&i.status==='published'&&i.body.period===s.period)))}</span>${!parent()?btn(own?'세 줄 학습 정리 확인':'세 줄 학습 정리 쓰기','reflection-session',s.period):''}</div>`;}).join('')}</section>`;
  }
  function classView(){
    const schedules=classLessonStudents();const periods=[...new Set(schedules.map(s=>s.period))].sort(comparePeriods);if(!periods.includes(period))period=periods[0]||'';
    const byId=new Map(c().state.students.map(student=>[student.id,student]));
    const ids=[...new Set(schedules.filter(s=>s.period===period).map(s=>s.studentId))]
      .sort((a,b)=>compareStudents(byId.get(a),byId.get(b)));
    return `${toolbar('오늘 수업','직전 과제를 확인하고, 같은 진도 학생은 함께 기록하세요.',`${btn('주간 일지 출력','weekly-print')}<input type="date" data-ac-date value="${day}" />`)}${statusNotice()}${pendingLessonQueue()}${reflectionQueue()}${classTeacherFilter()}<div class="tabs">${periods.map(p=>btn(h(lessonTime(p)),'period',p,p===period?'primary':'')).join('')||empty('선택한 강사의 오늘 수업이 없습니다.')}</div><div class="ac-selection"><span>${selected.size}명 선택</span>${btn('현재 반 전체 알림장','class-bulk-lesson','','primary')}${btn('현재 시간 전체 선택','select-class')}${btn('선택 해제','clear')}${btn('선택 학생 알림장','bulk-lesson')}${btn('과제 출제','assign')}${btn('단원평가 기록','assessment-batch')}</div><div class="ac-student-list">${ids.map(id=>{
      const s=byId.get(id);if(!s)return '';
      const prior=previousHomework(items,c().state.records,id,day);
      const hw=rows('homework').filter(i=>i.student_id===id&&i.day<day).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0];
      const ref=findLessonReflection(items,id,day,period);
      const linked=pairedPeriods(lessonStudents(),id,period);
      const att=rows('attendance').find(i=>i.student_id===id&&i.day===day&&i.body.period===period);
      return `<article class="panel ac-student-row"><div class="ac-student-summary"><div class="ac-check"><input type="checkbox" aria-label="${h(s.name)} 선택" data-ac-select="${id}" ${selected.has(id)?'checked':''} />${studentLink(id)}<small>${h(s.schoolYear||'')}</small></div><div class="ac-prior"><small>직전 과제 ${h(prior.day)}</small><span>${h(prior.text)}</span>${hw?`${badge(hw.status)} ${btn('사진·검사','homework',hw.id)}`:''}</div><div class="ac-student-actions">${att?badge(({present:'출석',late:'지각',absent:'결석'})[att.status]||att.status):''}${btn('학습기록','history',id)}</div></div><details class="ac-student-details"><summary>☰ 출결 · 학습 기록${ref?' · '+h(({submitted:'확인 대기',approved:'승인',returned:'수정 요청'})[ref.status]||ref.status):''}</summary><div class="ac-row-grid"><div><small>출결${linked.length===2?' · '+h(pairLabel(linked)):''}</small><div class="toolbar">${[['present','출석'],['late','지각'],['absent','결석']].map(([v,t])=>btn(t,'attendance',id+':'+v,att?.status===v?'primary':'')).join('')}</div></div><div><small>수업태도</small>${btn(att?.body.attitude||'기록하기','attitude',id)}</div><div><small>오늘 학습 리마인드</small>${ref?badge(ref.status):'미제출'} ${ref?btn('내용 확인','reflection-review',ref.id):''}</div></div></details></article>`;
    }).join('')||empty('이 날짜에 배정된 수업이 없습니다. 기존 시간표 관리에서 배정을 확인해주세요.')}</div><section class="panel"><h3>알림장 초안·게시 현황</h3>${rows('lesson_draft').filter(i=>i.day===day).map(i=>`<div class="ac-line"><span>${h(name(i.student_id))} ${badge(i.status)}</span>${btn('수정·게시','edit-lesson',i.id)}</div>`).join('')||empty('아직 작성된 알림장이 없습니다.')}</section>`;
  }
  const studentLink=id=>btn(h(name(id)),'student-info',id,'ac-student-link');
  function studentInfo(id){
    if(!staff())return;
    const s=allStudents().find(x=>x.id===id);
    if(!s)throw new Error('현재 명단에서 학생을 찾을 수 없습니다.');
    const schedule=c().state.schedules.filter(x=>x.studentId===id);
    const line=(label,values)=>`<p><b>${label}</b> ${h(values.filter(Boolean).join(' · ')||'등록 전')}</p>`;
    const group=(kind,label,values)=>{
      const list=rows(kind).filter(x=>x.student_id===id).sort((a,b)=>b.day.localeCompare(a.day));
      return `<details><summary>${label} · ${list.length}건</summary>${list.map(x=>line(h(x.day),[x.title,...values(x.body)])).join('')||'기록이 없습니다.'}</details>`;
    };
    const dialog=document.createElement('dialog');
    dialog.className='ac-student-info';
    dialog.setAttribute('aria-label','학생 정보');
    dialog.innerHTML=`<header class="between"><h2>${h(s.name)} · 학생 정보</h2><button type="button" autofocus>닫기</button></header>
      ${line('기본 정보',[s.schoolName,s.schoolYear,s.status,s.enrolledOn&&s.enrolledOn+' 등록'])}
      ${admin()?`<details><summary>연락처</summary>${line('학생',[s.studentPhone])}${line('보호자',[s.parentName,s.parentRelation,s.parentPhone])}${s.parent2Phone?line('보호자',[s.parent2Name,s.parent2Relation,s.parent2Phone]):''}</details>`:''}
      <h3>수업과 담당 선생님</h3>${schedule.map(x=>line(h(x.day),[lessonTime(x.period),x.lessonType,...(x.teacherIds||[]).map(teacher)])).join('')||'등록된 시간표가 없습니다.'}
      ${group('progress','교재와 진도',b=>[b.course,b.track,b.unit,b.stage])}
      ${group('assessment','평가 결과',b=>[b.unit,b.score!=null?b.score+'점':'',b.total&&'만점 '+b.total+'점'])}
      <h3>날짜별 출결 · 과제 · 수업기록</h3>${learningHistory(id,true)}`;
    document.querySelector('.academy').append(dialog);
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    dialog.showModal();
  }
  function canReturn(r){
    return staff()&&r?.kind==='reflection'&&r.status==='submitted'&&visibleReflections().includes(r)&&!reflectionLocked(r)&&!reflectionPublished(r)&&!reviewFor(r.id)?.lesson_id;
  }
  const returnButton=r=>canReturn(r)?btn('학생에게 반려','return-writing',r.id,'ac-return-writing'):r.status==='returned'?badge('재제출 대기'):'';
  function revisionNotice(){
    if(staff()||parent())return '';
    return rows('reflection').filter(r=>r.student_id===uid()&&r.status==='returned'&&!reflectionLocked(r)).map(r=>
      `<section class="panel ac-revision"><h3>다시 써 주세요</h3><small>${h(r.day)} · ${h(r.body.period)}</small><p class="notice-copy">${h(r.body.feedback)}</p>${btn('수정하고 다시 제출하기','reflection-date',r.day+'|'+(r.body.period||''),'primary')}</section>`).join('');
  }
  function learningHistory(id,inline=false){
    const legacy=c().state.records.filter(r=>!r.hidden&&r.studentIds.includes(id));
    const kinds=['lesson','homework','reflection','attendance'];
    const history=items.filter(i=>i.student_id===id&&kinds.includes(i.kind));
    const days=[...new Set([...legacy.map(r=>r.lessonDate),...history.map(i=>i.day)])].sort((a,b)=>b.localeCompare(a));
    const line=(label,value)=>value?`<p class="notice-copy"><strong>${label}</strong> ${h(value)}</p>`:'';
    const content=days.map((d,index)=>`<details class="ac-history-day" ${index===0?'open':''}><summary>${h(d)}</summary>${legacy.filter(r=>r.lessonDate===d).map(r=>`<article class="ac-history-entry"><h4>수업 기록 · ${h(r.period||'')}${r.isDraft?' · 초안':''}</h4>${line('교재·단원',[r.material,r.unit].filter(Boolean).join(' · '))}${line('공부한 내용',r.content)}${line('과제',r.assignment)}${line('출결',r.attendance)}${line('과제 확인',r.homework)}${line('수업 메모',r.focus)}${line('테스트',r.testName)}${line('학부모 알림장',r.parentMessage)}${line('학생 알림장',r.studentMessage)}</article>`).join('')}${history.filter(i=>i.day===d).map(i=>`<article class="ac-history-entry"><h4>${{lesson:'수업 알림장',homework:'과제',reflection:'학생 학습 리마인드',attendance:'출결·수업태도'}[i.kind]} ${badge(({present:'출석',late:'지각',absent:'결석'})[i.status]||i.status)}</h4>${i.kind==='lesson'?line('교재·단원',[i.body.material,i.body.unit].filter(Boolean).join(' · '))+line('공부한 내용',i.body.content)+line('과제',i.body.assignment)+line('학부모 알림장',rows('parent_message').find(m=>m.body.lesson_id===i.id)?.body.text)+line('학생 알림장',rows('student_message').find(m=>m.body.lesson_id===i.id)?.body.text):i.kind==='homework'?line('과제',i.title)+line('안내',i.body.description)+line('검사 메모',i.body.feedback)+filesHtml(i.body.files):i.kind==='reflection'?line('공부한 내용',[i.body.material,i.body.unit,i.body.pages].filter(Boolean).join(' · '))+line('배운 점',i.body.learned)+line('과제',i.body.assignment)+line('느낀 점',i.body.feeling):line('수업 시간',i.body.period)+line('수업태도',i.body.attitude)}</article>`).join('')}</details>`).join('');
    if(inline)return content||empty('등록된 학습기록이 없습니다.');
    return `<div class="ac-overlay"><section class="ac-dialog" role="dialog" aria-modal="true" aria-label="${h(name(id))} 학습기록"><div class="between"><h2>${h(name(id))} 학습기록</h2>${btn('닫기','close')}</div><p class="muted small">날짜를 누르면 수업 내용·과제·출결·알림장을 확인할 수 있습니다.</p>${content||empty('등록된 학습기록이 없습니다.')}</section></div>`;
  }
  function replyAuthor(reply){
    if(reply.owner_id===uid())return parent()?'학부모님(나)':'나';
    const writer=c().state.teachers.find(t=>t.id===reply.owner_id);
    if(writer)return `${writer.name} ${{admin:'원장',deputy:'부원장',teacher:'선생님',assistant:'조교'}[writer.role]||'선생님'}`;
    return reply.body.author_name||'작성자';
  }
  function dueLabel(value){
    if(!value)return '다음 수업 전까지';
    return /Z$|[+-]\d\d:\d\d$/.test(value)?journalTime(value):String(value).replace('T',' ');
  }
  function currentHomeworkPanel(){
    // 같은 숙제가 알림장 여러 개에 들어 있어도 한 번만 보여줍니다.
    const id=current(),list=homeworkOverview(items,legacyRecords,id,date(),{student:!parent()}).filter((x,i,all)=>all.findIndex(y=>String(y.text).trim()===String(x.text).trim()&&String(y.due||'')===String(x.due||''))===i);
    const refs=parent()?[]:rows('reflection').filter(r=>r.student_id===id&&r.status!=='draft'&&r.body.feedback).sort((a,b)=>b.day.localeCompare(a.day)).slice(0,3);
    const messages=parent()?[]:rows('student_message').filter(r=>r.student_id===id&&r.body.text).sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,3);
    return `<section class="panel ac-current-homework"><div class="between"><h2>해야 할 과제</h2>${!parent()?btn('선생님께 질문','question'):btn('과제 문의하기','question')}</div>${list.map(x=>`<article><small>${h(x.day)} · ${h(x.source)} ${h(lessonTime(x.period))}</small><p class="notice-copy"><strong>${h(x.text)}</strong></p><p class="ac-homework-deadline">마감 · ${h(dueLabel(x.due))}</p></article>`).join('')||empty('선생님이 확인한 과제가 아직 없습니다.')}${refs.length||messages.length?`<h3>선생님의 피드백</h3>${refs.map(r=>`<p class="notice-copy"><small>${h(r.day)}</small><br>${h(r.body.feedback)}</p>${btn('내가 쓴 글 보기','reflection-date',r.day+'|'+(r.body.period||''))}`).join('')}${messages.map(m=>`<p class="notice-copy">${h(m.body.text)}</p>`).join('')}`:''}</section>`;
  }
  function parentMessageCollection(){
    const list=parentConversation(items,current());
    return `<section class="panel"><div class="between"><h3>선생님과의 소통</h3>${btn('선생님께 메시지 보내기','question')}</div><details><summary>학부모 전용 글·문의·답변 모아보기 (${list.length})</summary>${list.map(x=>`<article class="ac-reply"><small>${x.kind==='parent_message'?'선생님이 학부모님께':h(replyAuthor(x))} · ${h(journalTime(x.created_at))}</small><p class="notice-copy">${h(x.body.text)}</p>${btn('대화 이어가기','thread',x.kind==='question'?x.id:x.body.thread||x.body.lesson_id)}</article>`).join('')||empty('아직 주고받은 내용이 없습니다.')}</details></section>`;
  }
  const attendanceOptions=[['','선택 / 기존 유지'],['present','출석'],['late','지각'],['absent','결석']];
  const homeworkStatusOptions=[['','선택 / 기존 유지'],['완료','완료'],['일부','일부'],['미완료','미완료']];
  const attitudeOptions=[['','선택 / 기존 유지'],['좋음','좋음'],['보통','보통'],['집중 필요','집중 필요']];
  function statusSelect(label,key,list,value='',attrs=''){
    return `<label>${label}<select name="${h(key)}" ${attrs}>${opts(list,value)}</select></label>`;
  }
  function lessonChecks(d,bulk=false){
    const master=key=>bulk?`data-ac-bulk-master="${key}"`:'';
    return `<div class="ac-lesson-checks ${bulk?'ac-bulk-defaults':''}">`+statusSelect(bulk?'전체 출석':'출석','attendance',attendanceOptions,d.attendance||'',master('attendance'))+statusSelect(bulk?'전체 과제수행도':'과제수행도','homework_status',homeworkStatusOptions,d.homework_status||'',master('homework_status'))+statusSelect(bulk?'전체 수업집중도':'수업집중도','attitude',attitudeOptions,d.attitude||'',master('attitude'))+`<label class="ac-due-choice"><span><input type="checkbox" data-ac-custom-due ${d.assignment_due?'checked':''}/> 마감일 직접 지정</span><small>기본: 다음 수업 전까지</small><input type="hidden" name="assignment_due" value=""/><input type="datetime-local" name="assignment_due" aria-label="과제 지정 마감일" value="${h(d.assignment_due||'')}" ${d.assignment_due?'required':'disabled hidden'}/></label>`+`</div>`;
  }
  function bulkStudentChecks(ids){
    return `<details class="ac-bulk-status"><summary>대상 학생 ${ids.length}명 · 제외 / 개별 수정</summary><input type="hidden" name="bulk_mode" value="1"/><p class="muted small">체크한 학생에게만 적용합니다. 기존에 따로 작성한 내용은 유지하며, 다른 내용은 아래에서 입력하세요.</p><div class="ac-bulk-status-list">${ids.map(id=>{
      const targetPeriod=pendingTargets?.find(t=>t.studentId===id)?.period||period;
      const att=rows('attendance').find(x=>x.student_id===id&&x.day===day&&x.body.period===targetPeriod);
      const draft=rows('lesson_draft').find(x=>x.student_id===id&&x.day===day&&x.body.period===targetPeriod);
      const d=pendingTargets?.filter(t=>t.studentId===id).length>1?{}:pendingStatusValues(id,targetPeriod);
      return `<div class="ac-bulk-status-row"><label class="ac-bulk-student"><input type="checkbox" name="lessonStudent" value="${h(id)}" checked/>${h(name(id))}</label>${statusSelect('출석',`attendance:${id}`,attendanceOptions,d.attendance,`data-ac-student-status="attendance"`)}${statusSelect('과제수행도',`homework_status:${id}`,homeworkStatusOptions,d.homework_status,`data-ac-student-status="homework_status"`)}${statusSelect('수업집중도',`attitude:${id}`,attitudeOptions,d.attitude,`data-ac-student-status="attitude"`)}<details class="ac-bulk-individual"><summary>${h(name(id))} 개별 내용${draft?' · 기존 초안 있음':''}</summary><label class="ac-bulk-student"><input type="checkbox" name="individual:${h(id)}"/>이 학생은 입력한 개별 내용만 적용</label>${area('개별 수업 내용',`content:${id}`,draft?.body.content||'')}${area('개별 과제',`assignment:${id}`,draft?.body.assignment||'')}${area('개별 학부모 코멘트',`parent_message:${id}`,draft?.body.parent_message||'')}</details></div>`;
    }).join('')}</div></details>`;
  }
  function parentLearningSummary(){
    const id=current(), lessons=rows('lesson').filter(i=>i.student_id===id&&i.status==='published');
    const legacy=legacyRecords.filter(r=>r.student_id===id);
    const dates=new Set([...lessons.map(i=>i.day),...legacy.map(r=>r.lesson_date)]);
    const detail=(label,value)=>value?`<p class="notice-copy"><span class="muted">${label}</span> <strong>${h(value)}</strong></p>`:'';
    const cards=lessons.filter(i=>i.day===journalDay).map(i=>{
      const message=rows('parent_message').find(m=>m.body.lesson_id===i.id);
      const replies=rows('reply').filter(r=>r.body.thread===i.id&&r.audience==='parent').sort((a,b)=>a.created_at.localeCompare(b.created_at));
      return `<article class="panel ac-parent-journal"><h3>오늘 수업알림장</h3>${i.body.period&&i.body.period!=='오늘 수업'?`<small class="muted">${h(lessonTime(i.body.period))}</small>`:''}${detail('교재·단원',[i.body.material,i.body.unit].filter(Boolean).join(' · '))}${detail('페이지',i.body.pages)}${message?.body.text?'':detail('배운 내용',i.body.learned||i.body.reflection?.learned)}<p class="notice-copy">${h(message?.body.text||i.body.content||'')}</p>${detail('과제',i.body.assignment)}${detail('테스트',i.body.assessments)}<div class="toolbar">${filesHtml(i.body.files)}</div><h4>학부모 코멘트</h4>${replies.map(r=>`<article class="ac-reply"><small>${h(replyAuthor(r))} · ${h(journalTime(r.created_at))}</small><p class="notice-copy">${h(r.body.text||'')}</p></article>`).join('')}<form data-ac-form="reply" data-id="${h(i.id)}">${area('학원이나 선생님께 궁금하신 점을 편하게 남겨주세요.','text',parentCommentDrafts.get(i.id)||'','수업, 과제, 아이의 근황 등 편하게 적어주세요.')}<input type="hidden" name="audience" value="parent"/><p class="ac-form-status" role="status"></p><button class="primary" type="submit">코멘트 남기기</button></form></article>`;
    }).join('')+legacy.filter(r=>r.lesson_date===journalDay).map(r=>`<article class="panel"><h3>수업 알림장</h3><p class="notice-copy">${h(r.parent_message||r.content||'')}</p>${detail('과제',r.assignment)}${btn('이 수업에 대해 문의하기','question')}</article>`).join('');
    const latest=[...dates].sort().at(-1);
    return `${currentHomeworkPanel()}${parentMessageCollection()}<div class="ac-parent-layout"><section class="panel ac-parent-calendar"><div class="between"><h3>학습 달력</h3>${btn('오늘','journal-today')}</div><div class="between">${btn('‹','journal-prev')}<strong>${h(journalMonth)}</strong>${btn('›','journal-next')}</div><div class="ac-week">${['일','월','화','수','목','금','토'].map(d=>`<span>${d}</span>`).join('')}</div><div class="ac-days">${journalCalendarDays(journalMonth).map((d,index)=>`<button type="button" data-ac="journal-day" data-id="${d}" aria-label="${d}${dates.has(d)?' 알림장 있음':''}" aria-pressed="${d===journalDay}" class="${d===journalDay?'selected ':''}${d.slice(0,7)!==journalMonth?'ac-outside-month ':''}${index%7===0||holiday(d)?'ac-sunday':index%7===6?'ac-saturday':''}">${Number(d.slice(-2))}${dates.has(d)?'<small>● 알림장</small>':''}</button>`).join('')}</div><p class="muted small">날짜를 누르면 그날의 수업 내용과 과제를 볼 수 있습니다.</p>${latest?btn('최근 알림장 보기','journal-day',latest):''}<div class="ac-parent-contact">${btn('학원·선생님께 문의하기','question')}<button data-route="academy_inbox">문의·답변 확인</button></div></section><section><h2 class="ac-journal-date">${h(journalDay)} · ${h(name(id))}</h2>${cards||`<section class="panel">${empty('이 날짜에 게시된 알림장이 없습니다. 다른 날짜를 선택해주세요.')}${btn('학원·선생님께 문의하기','question')}</section>`}</section></div>`;
  }
  // 독수리 캘린더: 학원 일정·공지·방학·휴원 (보충 일정은 제외 — 보충은 개별 안내)
  const ACADEMY_CLOSED=['휴원','학원 방학','재량휴업일'];
  function academyDayEvents(d){return c().state.academicEvents.filter(e=>e.type!=='보충'&&e.type!=='보충취소'&&e.startDate<=d&&e.endDate>=d);}
  function dayEventsPanel(d){
    const ev=academyDayEvents(d),hol=holiday(d);
    if(!ev.length&&!hol)return '';
    return `<section class="panel ac-day-events"><h3>${d===date()?'오늘':h(d.slice(5).replace('-','/'))} 학원 일정</h3>${hol?`<p><span class="badge bad">공휴일</span> ${h(hol)}</p>`:''}${ev.map(e=>`<p><span class="badge ${ACADEMY_CLOSED.includes(e.type)?'warn':''}">${h(e.type==='안내'?'공지':e.type)}</span> ${h(e.title)}${e.startDate!==e.endDate?` <small class="muted">${h(e.startDate.slice(5))}~${h(e.endDate.slice(5))}</small>`:''}</p>`).join('')}</section>`;
  }
  function learningSummary(){
    if(parent())return parentLearningSummary();
    const id=current(),lessons=rows('lesson').filter(i=>i.student_id===id&&i.status==='published');
    const refs=rows('reflection').filter(i=>i.student_id===id),legacy=legacyRecords.filter(r=>r.student_id===id);
    const homework=currentAssignments(lessons,legacy,id,date());
    const plans=rows('class_plan').filter(i=>i.student_id===id&&i.day===date());
    // 같은 날짜 화면에서 이미 보여준 문장(숙제 등)은 다시 보여주지 않습니다.
    const shown=new Set(journalDay===date()?homework.map(x=>String(x.assignment||'').trim()):[]);
    // 오늘 숙제는 맨 위 '해야 할 과제'에서 한 번만 보여줍니다.
    const detail=(label,value)=>{const v=String(value||'').trim();if(!v||shown.has(v)||(label==='숙제'&&journalDay===date()))return '';shown.add(v);return `<p class="notice-copy"><span class="muted">${label}</span><br>${h(v)}</p>`;};
    const seenLessons=new Set();
    const dayLessons=lessons.filter(i=>i.day===journalDay).filter(i=>{const k=[i.body.period,i.body.content,i.body.assignment].join('|');if(seenLessons.has(k))return false;seenLessons.add(k);return true;});
    const cards=refs.filter(i=>i.day===journalDay).map(i=>`<article class="panel"><div class="between"><h3>내 수업 기록</h3>${reflectionLocked(i)?'<span class="badge good">선생님 확인 완료</span>':i.status==='submitted'?'<span class="badge">제출 완료 · 선생님 확인 전</span>':badge(i.status)}</div><small>${h(i.body.period||'')}${i.created_at&&new Date(i.created_at).toLocaleDateString('en-CA',{timeZone:'Asia/Seoul'})>i.day?' · 늦게 작성한 기록':''}</small>${detail('공부한 내용',i.body.learned)}${detail('숙제',i.body.assignment)}${detail('오늘의 생각',i.body.feeling)}${detail('선생님의 한마디',i.body.feedback)}${reflectionLocked(i)?'':btn('이어서 쓰기','reflection-date',i.day+'|'+(i.body.period||''))}</article>`).join('')+
      legacy.filter(i=>i.lesson_date===journalDay).map(i=>`<article class="panel"><h3>수업 알림장</h3>${detail('공부한 내용',i.content)}${detail('숙제',i.assignment)}${detail('선생님의 한마디',i.student_message)}</article>`).join('');
    const ownToday=refs.some(i=>i.day===journalDay);
    const writeBox=journalDay>date()?empty('아직 수업 전이에요.'):ownToday?'':`<section class="panel ac-reflection-entry"><div><h3>${journalDay===date()?'오늘':h(journalDay.slice(5).replace('-','/'))} 수업 기록 쓰기</h3><p>공부한 내용 · 숙제 · 오늘의 생각</p></div>${journalDay===date()?btn('작성하기','reflection','','primary'):btn('작성하기','reflection-date',journalDay,'primary')}</section>`;
    return `${currentHomeworkPanel()}${studentSessionsPanel()}${plans.some(p=>p.body.content&&p.body.content!==p.body.assignment)?`<section class="panel"><h3>오늘 수업 안내</h3>${plans.filter(p=>p.body.content&&p.body.content!==p.body.assignment).map(p=>`<p class="notice-copy">${h(p.body.content)}</p>`).join('')}</section>`:''}<section class="panel ac-student-calendar"><div class="between"><h3>독수리 캘린더</h3>${btn('오늘','journal-today')}</div><div class="between">${btn('‹','journal-prev')}<strong>${h(journalMonth)}</strong>${btn('›','journal-next')}</div><div class="ac-week">${['일','월','화','수','목','금','토'].map(d=>`<span>${d}</span>`).join('')}</div><div class="ac-days">${journalCalendarDays(journalMonth).map((d,index)=>{
      const own=refs.filter(i=>i.day===d),published=lessons.some(i=>i.day===d)||legacy.some(i=>i.lesson_date===d);
      const ev=academyDayEvents(d),closed=ev.some(e=>ACADEMY_CLOSED.includes(e.type));
      const label=own.some(i=>i.status==='returned')?'수정':own.some(i=>i.status==='draft')?'작성 중':own.length?'작성':published?'알림장':'';
      return `<button type="button" data-ac="journal-day" data-id="${d}" aria-label="${d} ${label}" aria-pressed="${d===journalDay}" class="${d===journalDay?'selected ':''}${d.slice(0,7)!==journalMonth?'ac-outside-month ':''}${closed?'ac-academy-closed ':''}${index%7===0||holiday(d)?'ac-sunday':index%7===6?'ac-saturday':''}">${Number(d.slice(-2))}${label?'<span class="ac-record-dot" aria-hidden="true">●</span>':''}${ev.length||holiday(d)?'<span class="ac-event-dot" aria-hidden="true">●</span>':''}</button>`;
    }).join('')}</div><p class="muted small ac-cal-legend"><span class="ac-record-dot">●</span> 내 수업 기록 <span class="ac-event-dot">●</span> 학원 일정·공휴일 · 날짜를 누르면 아래에 보여요.</p></section>${dayEventsPanel(journalDay)}<section class="ac-day-records"><h3>${journalDay===date()?'오늘':h(journalDay)} 수업 기록</h3>${cards}${writeBox}</section>`;
  }
  const reviewFor=id=>requiredReviews.find(r=>r.source_id===id);
  const assignedToMe=id=>c().state.schedules.some(s=>s.studentId===id&&s.teacherIds?.includes(uid()));
  const reviewDone=r=>!!(r?.teacher_at&&r?.director_at);
  function reviewStatus(source){
    const r=reviewFor(source.id);
    return (source.kind==='reflection'?badge(r?.lesson_id?'알림장 발행 완료':'알림장 발행 필요'):'')+badge(r?.teacher_at?'담임 확인 완료 · '+teacher(r.teacher_id):'담임 확인 대기')+badge(r?.director_at?'관리자 확인 완료 · '+teacher(r.director_id):'관리자 확인 대기');
  }
  function reviewActions(source){
    const r=reviewFor(source.id);if(!requiredReviewsReady)return '';
    if(source.kind==='reflection'&&!r?.lesson_id)return '';
    return (!r?.teacher_at&&(admin()||assignedToMe(source.student_id))?btn('담임 확인 ✓','required-teacher',source.id):'')+(!r?.director_at&&admin()?btn('관리자 확인 ✓','required-director',source.id):'');
  }
  function parentCommentSources(){return commentReviews.map(r=>items.find(i=>i.id===r.comment_id)).filter(i=>i&&(admin()||assignedToMe(i.student_id)));}
  function doubleCheckSources(){
    const ids=new Set([...requiredReviews.map(r=>r.source_id),...commentReviews.map(r=>r.comment_id),...visibleReflections().filter(r=>r.status!=='draft').map(r=>r.id)]);
    return items.filter(i=>ids.has(i.id)&&(admin()||assignedToMe(i.student_id)));
  }
  const sourceDone=i=>reviewDone(reviewFor(i.id))&&(i.kind!=='reflection'||!!reviewFor(i.id)?.lesson_id);
  const sourceType=i=>i.kind==='reflection'?'학생 수업기록':i.audience==='parent'?'학부모 글':'학생 질문·대화';
  function parentComments(){
    const list=doubleCheckSources().sort((a,b)=>b.updated_at.localeCompare(a.updated_at));
    const filtered=list.filter(i=>(commentFilter!=='pending'||!sourceDone(i))&&(commentFilter!=='teacher'||!reviewFor(i.id)?.teacher_at)&&(commentFilter!=='director'||!reviewFor(i.id)?.director_at)&&(!commentSearch||[name(i.student_id),i.body.text,i.body.learned,i.body.assignment].join(' ').includes(commentSearch)));
    return toolbar('더블체크','학생·학부모 소통, 담임과 관리자가 함께 확인합니다.',btn('새로고침','reload'))+statusNotice()+`<div class="toolbar"><input data-comment-search placeholder="학생 이름·내용 검색" value="${h(commentSearch)}"/><select data-comment-filter>${opts([['pending','확인 필요'],['all','전체 기록'],['teacher','담임 미확인'],['director','관리자 미확인']],commentFilter)}</select></div>`+filtered.map(i=>`<article class="panel" id="comment-${i.id}"><div class="between"><strong>${h(name(i.student_id))} · ${sourceType(i)}</strong><small>${h(journalTime(i.created_at))}</small></div>${i.kind==='reflection'?reflectionText(i):'<p class="notice-copy">'+h(i.body.text||'')+'</p>'}<div class="toolbar">${reviewStatus(i)}${reviewActions(i)}${i.kind==='reflection'?btn(reviewFor(i.id)?.lesson_id?'알림장 확인·수정':'일지 작성','reflection-lesson',i.id):btn('답글 달기','comment-reply',i.id)+btn('대화 보기','review-thread',i.id)}</div></article>`).join('')+(filtered.length?'':empty('확인할 글이 없습니다. 전체 기록에서 처리한 글을 볼 수 있습니다.'));
  }
  function inbox(){
    const qs=rows('question').filter(i=>staff()||i.student_id===current());
    const hs=rows('homework').filter(i=>staff()||i.student_id===current()).sort((a,b)=>(a.status==='submitted'?-1:1)-(b.status==='submitted'?-1:1));
    return `${toolbar('과제·질문','사진을 확인하고, 필요한 답변을 남겨주세요.',btn('질문·문의 작성','question'))}${statusNotice()}${staff()?'':chips()}<section class="panel"><h3>질문과 문의</h3>${qs.map(i=>`<div class="ac-line"><div>${badge(i.status)} <strong>${h(i.title)}</strong><small>${h(name(i.student_id))} · ${i.audience==='parent'?'학부모':'학생'} · ${h(teacher(i.assignee_id))}</small></div>${btn('답변·대화','thread',i.id)}</div>`).join('')||empty('새 질문이 없습니다.')}</section><section class="panel"><h3>과제 제출함</h3>${hs.map(i=>`<div class="ac-line"><div><strong>${h(name(i.student_id))} · ${h(i.title)}</strong> ${badge(i.status)}</div>${btn('확인','homework',i.id)}</div>`).join('')||empty('제출할 과제가 없습니다.')}</section>`;
  }
  const schoolGrades=['초1','초2','초3','초4','초5','초6'];
  function schoolGrade(id=current()) {const s=allStudents().find(s=>s.id===id);return s?.schoolYear||s?.school_year||'';}
  function gradeFields(body={},sid=current()) {
    return `<div class="ac-grade-fields">`+select('기록 학년','school_grade',[['','미분류'],...schoolGrades.map(x=>[x,x])],body.school_grade??schoolGrade(sid))+select('학기','term',[['','미분류'],['1','1학기'],['2','2학기']],body.term||'')+select('초등 단원','unit_no',[['','해당 없음'],...[1,2,3,4,5,6].map(x=>[String(x),x+'단원'])],body.unit_no||'')+`</div>`;
  }
  const addedGrades=new Map();
  const gradePreferenceKey=id=>'academy-grade-tabs:'+uid()+':'+id;
  function extraGrades(id){
    if(!addedGrades.has(id)){let values=[];try{values=JSON.parse(localStorage.getItem(gradePreferenceKey(id))||'[]');}catch{}addedGrades.set(id,Array.isArray(values)?values.filter(g=>schoolGrades.includes(g)):[]);}
    return addedGrades.get(id);
  }
  function schoolReport(id){
    const records=rows('assessment').filter(i=>i.student_id===id&&i.body.category==='단원평가');
    const currentGrade=schoolGrade(id);
    const shown=schoolGrades.filter(g=>g===currentGrade||extraGrades(id).includes(g)||records.some(r=>r.body.school_grade===g));
    const remaining=schoolGrades.filter(g=>!shown.includes(g));
    return `<section class="panel ac-school-report"><div class="between"><h3>학년별 단원평가 기록</h3><div class="toolbar">${staff()&&remaining.length?`<select data-add-grade aria-label="추가할 학년">${opts(remaining.map(g=>[g,g]),remaining.find(g=>schoolGrades.indexOf(g)>schoolGrades.indexOf(currentGrade))||remaining[0])}</select>${btn('학년 추가','grade-add')}`:''}</div></div><form data-ac-form="school-scores" data-student="${h(id)}">${staff()?`<div class="ac-score-controls">${input('새 기록 시험일','exam_day',date(),'date')}<small>빈칸 클릭 후 점수 입력 · 기본 100점 만점</small></div>`:''}${shown.map(g=>{
      const slots=[1,2,3,4,5,6].map(n=>[String(n),n+'단원']);
      const gradeRecords=records.filter(r=>r.body.school_grade===g);
      return `<details class="ac-grade-section" data-grade="${g}" open><summary>${g.replace('초','초등 ').replace('중','중등 ').replace('고','고등 ')}학년 ${g===currentGrade?'<em>현재 학년</em>':''}</summary><div class="ac-semesters">${['1','2'].map(term=>`<div class="ac-term"><h4>${term}학기</h4><div class="ac-exam-slots" style="--slot-count:${slots.length}">${slots.map(([key,label])=>{
        const matches=gradeRecords.filter(r=>String(r.body.term)===term&&String(r.body.unit_no)===key).sort((a,b)=>b.day.localeCompare(a.day)||b.created_at.localeCompare(a.created_at));
        const r=matches[0];
        return `<label class="ac-exam-slot"><strong>${label}</strong>${staff()?`<input type="number" min="0" max="${r?.body.total??100}" step="any" data-school-score data-grade="${g}" data-term="${term}" data-slot="${key}" data-record="${r?.id||''}" data-original="${r?.body.score??''}" value="${r?.body.score??''}" placeholder="—" aria-label="${g} ${term}학기 ${label} 점수" title="${r?h(r.day+' · '+r.title):'점수 입력'}"/>`:`<span>${r?h(r.body.score):'—'}</span>`}${r&&Number(r.body.total)!==100?`<small>/${h(r.body.total)}</small>`:''}${matches.length>1?`<small>${matches.length}회 · 최근 점수</small>`:''}</label>`;
      }).join('')}</div></div>`).join('')}</div></details>`;
    }).join('')}${staff()?'<p class="ac-form-status" role="status"></p><button type="submit" class="primary">변경한 점수 저장</button>':''}</form><p class="muted small">기존 점수를 고치면 해당 기록이 수정됩니다. 이전 시험 내역과 추가 시험은 전체 평가 목록에서 관리하세요.</p></section>`;
  }

  function growth(){
    const id=current();return `${toolbar('성장기록','성적과 성실한 학습 활동을 따로 기록합니다.',staff()?'<button data-action="openBulkMaterialForm">교재 여러 학생 배정</button>'+btn('단원평가 추가','assessment')+btn('교재·진도 추가','progress'):'')}${statusNotice()}${staff()?`<select data-ac-student>${opts(allStudents().map(s=>[s.id,s.name]),id)}</select>`:chips()}${schoolReport(id)}<details class="panel"><summary>평가 기록 목록 · 기존 기록 포함</summary><div class="ac-table-wrap"><table><thead><tr><th>날짜</th><th>평가</th><th>점수 / 만점</th><th>비율</th><th>클리닉</th></tr></thead><tbody>${rows('assessment').filter(i=>i.student_id===id).map(i=>`<tr><td>${i.day}</td><td>${h(i.title)}<small>${h(i.body.category)}${i.body.unit?' · '+h(i.body.unit):''}</small></td><td>${i.body.score} / ${i.body.total}</td><td>${i.body.percent}%<progress max="100" value="${i.body.percent}"></progress></td><td>${i.body.clinic?'완료':staff()?btn('완료 확인','clinic',i.id):'—'}${staff()?btn('수정','assessment-edit',i.id):''}</td></tr>`).join('')}</tbody></table></div></details><section class="panel"><h3>과정별 진도</h3>${rows('progress').filter(i=>i.student_id===id).map(i=>`<div class="ac-line"><div><strong>${h(i.body.course)} · ${h(i.title)}</strong><p>${h(i.body.unit)} · ${h(i.body.stage)}</p><small>이해도: ${h(i.body.understanding||'미확인')}</small></div>${staff()?btn('진도 수정','progress',i.id):''}</div>`).join('')||empty('교재를 배정하면 현행·선행 과정을 나란히 볼 수 있습니다.')}</section>${parent()?'':`<section class="panel"><div class="between"><h3>학습점수 랭킹</h3><select data-ac-rank>${opts([[1,'최근 1개월'],[3,'최근 3개월'],[6,'최근 6개월']],rankMonths)}</select></div>${admin()?`<div class="toolbar"><label>시상 시작<input type="date" data-ac-rank-start value="${rankStart}" /></label><label>시상 종료<input type="date" data-ac-rank-end value="${rankEnd}" /></label>${btn('기간 순위 확인','ranking')}${btn('시상 결과 CSV','rank-export')}</div>`:''}<p class="muted small">초등·중등·고등 그룹별 순위 · 동점은 공동 순위 · 학생에게는 다른 학생 이름을 가려 표시합니다.</p>${rankings.map(r=>`<div class="ac-line"><span>${h(r.school_group)}등부 · ${r.place}위 ${h(r.display_name)}</span><strong>${r.total}점</strong></div>`).join('')||btn('순위 불러오기','ranking')}<h4>내역 · 누적 ${points.filter(p=>p.student_id===id).reduce((s,p)=>s+p.points,0)}점</h4>${points.filter(p=>p.student_id===id&&p.points).slice(0,20).map(p=>`<div class="ac-line"><span>${p.earned_at.slice(0,10)} · ${h(p.reason)}</span><b>+${p.points}</b></div>`).join('')}</section>`}`;
  }
  function notificationRail(){
    if(!staff())return '';
    const assigned=id=>admin()||c().state.schedules.some(s=>s.studentId===id&&s.teacherIds?.includes(uid()));
    const events=[];
    for(const r of visibleReflections().filter(r=>r.status!=='draft'&&(admin()||assignedToMe(r.student_id))&&!(reviewDone(reviewFor(r.id))&&reviewFor(r.id)?.lesson_id)))events.push({at:r.updated_at,student:r.student_id,title:r.status==='returned'?'재제출 대기':'학생 수업기록',copy:r.status==='returned'?h(r.body.feedback||''):`<label class="ac-notification-select"><input type="checkbox" data-reflection-select="${h(r.id)}" aria-label="${h(name(r.student_id))} 알림에서 일지 선택" ${reflectionSelection.has(r.id)?'checked':''}/>일괄 일지에 포함</label>${reflectionText(r)}<div class="toolbar">${reviewStatus(r)}</div>`,actions:r.status==='returned'?'':returnButton(r)+btn(reviewFor(r.id)?.lesson_id?'알림장 확인·수정':'일지 작성','reflection-lesson',r.id)+reviewActions(r)});
    for(const r of rows('homework').filter(r=>r.status==='submitted'&&assigned(r.student_id)))events.push({at:r.updated_at,title:name(r.student_id)+' · 과제 제출',copy:`<p>${h(r.title)}</p><p>${h(r.body.description||'')}</p><p>${h(r.body.text||'')}</p>`,actions:btn('제출 검사','homework',r.id)});
    for(const r of rows('question').filter(r=>r.audience!=='parent'&&['open','answering'].includes(r.status)&&assigned(r.student_id)&&!reviewFor(r.id)))events.push({at:r.updated_at,title:name(r.student_id)+' · 질문',copy:`<p>${h(r.title)}</p><p>${h(r.body.text||'')}</p>`,actions:btn('답변','thread',r.id)});
    for(const r of doubleCheckSources().filter(i=>i.kind!=='reflection'&&!sourceDone(i)))events.push({at:reviewFor(r.id)?.updated_at||r.updated_at,title:name(r.student_id)+' · '+sourceType(r),copy:`<p>${h(r.body.text||'')}</p><div class="toolbar">${reviewStatus(r)}</div>`,actions:reviewActions(r)+btn('답글','comment-reply',r.id)});
    events.sort((a,b)=>String(b.at).localeCompare(String(a.at)));
    return `<aside class="ac-notification-rail" aria-label="알림 목록"><div class="between"><strong>🔔 알림 · 확인할 일 ${events.length}</strong>${btn('새로고침','reload')}</div><div class="toolbar">${btn(`선택 ${reflectionSelection.size}건 일괄 일지 작성`,'reflections-batch')}</div><div class="ac-notification-list">${events.map(n=>`<article>${n.student?studentLink(n.student)+' · ':''}<strong>${h(n.title)}</strong><div class="ac-reflection-copy">${n.copy}</div><small>${n.at?h(new Date(n.at).toLocaleString('ko-KR')):''}</small><div class="toolbar">${n.actions}</div></article>`).join('')||empty('확인할 알림이 없습니다.')}</div></aside>`;
  }
  function render(route){
    if(!uid())return '';
    if(loadedFor!==uid()&&!loadPromise)load().then(refresh);
    let content=route==='academy_comments'&&staff()?parentComments():route==='home'?home():route==='academy_class'?classView():route==='academy_inbox'?inbox():route==='academy_growth'&&staff()?growth():`${statusNotice()}${chips()}${learningSummary()}`;
    return `<div class="academy ${parent()?'ac-parent-view':''}">${staff()?`<div class="ac-workspace"><main class="ac-workspace-main">${content}</main>${notificationRail()}</div>`:revisionNotice()+content}${panel==='photo-class'?photoClass.render():panel}</div>${parent()?'<a class="ac-kakao-contact" href="https://pf.kakao.com/_rYZFb/chat" target="_blank" rel="noopener noreferrer" aria-label="카카오톡으로 독수리수학에 문의하기 (새 창)">💬 카카오톡 문의</a>':''}`;
  }
  function taskForm(shared){return form(shared?'分配 업무'.replace('分配','함께 할'):'내 할 일 추가','task',area('할 일 — 한 줄마다 별도 업무','titles','','학부모 상담 준비\n학습지 정리')+input('프로젝트 (선택)','project')+select('우선순위','priority',[['normal','보통'],['high','중요'],['urgent','긴급'],['low','낮음']],'normal')+input('마감일','due','', 'date')+(shared&&admin()?select('담당 직원','assignee',c().state.teachers.filter(t=>t.active).map(t=>[t.id,t.name]),uid()):`<input name="assignee" type="hidden" value="${uid()}"/>`)+`<input name="shared" type="hidden" value="${shared}"/>`+select('반복','repeat',[['none','반복 없음'],['daily','매일 (휴원일 제외)'],['weekly','매주 같은 요일'],['monthly','매월 같은 날짜']],'none')+input('반복 종료일','repeat_end','','date'));}
  function reflectionForm(){
    const sessions=reflectionSessions;
    const [year,month,dayOfMonth]=reflectionDay.split('-').map(Number);
    const weekday=['일','월','화','수','목','금','토'][new Date(Date.UTC(year,month-1,dayOfMonth)).getUTCDay()];
    const title=`${year}.${month}.${dayOfMonth}(${weekday}) 수업기록`;
    if(!period)period=sessions[0]?.period||'오늘 수업';
    const own=rows('reflection').find(i=>i.student_id===uid()&&i.day===reflectionDay&&i.body.period===period);
    if(own&&reflectionLocked(own))return form(title,'readonly',`<p>${own.status==='approved'?'하원 승인되었습니다.':'선생님이 확인해서 알림장으로 발행했어요. 이제 고칠 수 없어요.'}</p><div class="ac-reflection-copy">${reflectionText(own)}</div>`,own.id,btn('닫기','close'));
    const saved=own?.body||{};
    const prompts=[
      ['learned','오늘 공부한 내용은 무엇인가요?','배운 내용, 복습, 문제풀이, 오답 고치기, 시험 결과를 적어주세요.','예. 분모가 다른 분수를 통분해서 계산하는 방법을 배우고\n개념해결의 법칙 16~21쪽까지 풀었어요.'],
      ['assignment','다음 수업까지 해올 숙제는 무엇인가요?','숙제가 없다면 “없음”이라고 써주세요.','예. 개념해결의 법칙 오답 고치고, 22~23쪽 풀기'],
      ['feeling','오늘 공부하며 어떤 생각이 들었나요?','새롭게 알게 된 것 · 느낀 점 · 칭찬하고 싶은 점 · 앞으로 알고 싶은 것 중 하나를 골라 써주세요.','예. 틀렸던 문제를 혼자 다시 풀어서 뿌듯했어요.']
    ];
    return form(title,'reflection',`<div class="ac-reflection-intro">${sessions.length>1?`<small>${h(period.replace(/보충/g,'수업'))}</small>`:''}<p>수업을 마치면 세 칸을 적고 선생님께 보내주세요.</p></div>${sessions.length>1?`<div class="toolbar">${sessions.map(s=>btn(s.period.replace(/보충/g,'수업'),'reflection-date',reflectionDay+'|'+s.period,s.period===period?'primary':'')).join('')}</div>`:''}${own?.body.feedback?`<div class="ac-reflection-feedback"><strong>선생님의 한마디</strong><p>${h(own.body.feedback)}</p></div>`:''}<input type="hidden" name="record_day" value="${h(reflectionDay)}"/><input type="hidden" name="period" value="${h(period)}"/><div class="ac-writing-steps">${prompts.map(([key,title,hint,example],index)=>`<label class="ac-writing-step"><span class="ac-writing-heading"><b class="ac-step-number">${index+1}</b><strong>${title}</strong></span><span class="ac-writing-hint" id="reflection-hint-${key}">${hint}</span><textarea name="${key}" rows="2" required aria-describedby="reflection-hint-${key}" placeholder="${h(example)}">${h(saved[key]||'')}</textarea></label>`).join('')}</div>`,own?.id||'', (own?.status==='returned'?'':'<button type="submit" name="intent" value="draft" formnovalidate>임시저장</button>')+'<button type="submit" name="intent" value="submitted" class="primary">'+(own?.status==='returned'?'다시 제출하기':reflectionDay===date()?'<span>선생님께 보내기</span><small class="ac-dismissal-hint">(확인 후 하원가능)</small>':'기록 보내기')+'</button>');
  }
  const draftKey=kind=>`eagle-draft:${uid()}:${kind}:${reflectionDay}:${encodeURIComponent(period)}`;
  function lessonForm(i, source){
    const ids=i?[i.student_id]:[...selected],bulk=ids.length>1||pendingTargets?.length>1;
    const refs=pendingTargets?pendingTargets.map(t=>findLessonReflection(items,t.studentId,day,t.period)).filter(Boolean):ids.map(id=>findLessonReflection(items,id,i?.day||day,i?.body.period||period,source?.id||i?.body.reflection_id)).filter(Boolean);
    const own=source||(!bulk&&ids.length===1?refs[0]:null);
    const d={...reflectionLessonBody(own?.body),...i?.body,...(!bulk&&ids.length===1?pendingStatusValues(ids[0],i?.body.period||period,i?.day||day):{})};
    return form(i?'알림장 수정':bulk?'반 전체 알림장 작성':'알림장 쓰기','lesson',`<p>${ids.map(studentLink).join(', ')} · ${h(i?.day||day)} · ${h(pendingTargets?[...new Set(pendingTargets.map(t=>lessonTime(t.period)))].join(' · '):i?.body.period||period)}</p><input type="hidden" name="reflection_id" value="${h(own?.id||i?.body.reflection_id||'')}"/><div class="ac-lesson-compose"><${bulk?'details':'aside'} class="ac-lesson-source">${bulk?`<summary>학생이 쓴 세 줄 ${refs.length}건 보기</summary>`:'<h3>학생이 쓴 세 줄</h3>'}${refs.map(r=>`<article>${studentLink(r.student_id)}<p class="muted small">${h(r.body.material||'')} ${h(r.body.unit||'')} ${h(r.body.pages||'')}</p><h4>① 공부한 것</h4><p>${h(r.body.learned||'아직 작성하지 않았어요.')}</p><h4>② 숙제</h4><p>${h(r.body.assignment||'아직 작성하지 않았어요.')}</p><h4>③ 성취와 도전</h4><p>${h(r.body.feeling||'아직 작성하지 않았어요.')}</p>${bulk?'':returnButton(r)}</article>`).join('')||'<p class="muted">제출된 학생 기록이 없습니다. 선생님이 먼저 작성할 수 있어요.</p>'}</${bulk?'details':'aside'}><div class="stack ac-lesson-editor">`+
      input('수업 제목','title',i?.title||'오늘 수업')+(bulk?'':lessonChecks(d))+area('오늘 공부한 내용','content',d.content)+area('오늘의 숙제','assignment',d.assignment)+area('선생님 코멘트 · 학부모님께','parent_message',d.parent_message)+(bulk?`<details class="ac-bulk-status"><summary>출석 · 수행도 · 집중도 일괄 설정</summary>${lessonChecks(d,true)}</details>`+bulkStudentChecks(ids):'')+btn('AI 문장 다듬기','polish-form')+`<div class="ac-ai-result"></div><details class="ac-lesson-extra"><summary>교재·진도·추가 메모</summary><div class="stack">`+
      input('교재','material',d.material)+input('단원','unit',d.unit)+input('학습 과정 (입력하면 진도표에 자동 반영)','course',d.course)+select('진도 구분','track',['현행','선행','복습'].map(x=>[x,x]),d.track||'현행')+area('오늘 알게 된 것','learned',d.learned)+area('학생 소감','feeling',d.feeling)+area('선생님 관찰 키워드','keywords',d.keywords)+area('학생에게','student_message',d.student_message)+area('직원 내부 메모','internal_note',d.internal_note)+`</div></details></div></div>`,i?.id||'', `<button type="submit" name="intent" value="draft">${bulk?'선택 학생 초안 저장':'초안 저장'}</button><button type="submit" name="intent" value="publish" class="primary">${bulk?'선택 학생 게시하기':'게시하기'}</button>`);
  }
  function assessmentBatchForm(){
    const visible=new Set(classLessonStudents().filter(s=>s.period===period).map(s=>s.studentId));
    const ids=[...selected].filter(id=>visible.has(id));
    if(!ids.length)throw new Error('현재 수업에서 평가를 기록할 학생을 먼저 선택해주세요.');
    return form(`선택 학생 단원평가 · ${ids.length}명`, 'assessment-batch',`<div class="ac-assessment-fields">`+input('평가명','title')+`<input type="hidden" name="category" value="단원평가"/>`+input('단원 (선택)','unit')+input('시험일','day',day,'date')+input('만점·전체 문항 수','total',100,'number')+`</div>`+gradeFields({school_grade:([...new Set(ids.map(schoolGrade))].length===1?schoolGrade(ids[0]):'')})+`<p class="muted small">선택한 학생별 점수를 입력하세요. 빈칸은 저장하지 않습니다.</p><div class="ac-score-list">${ids.map(id=>`<label class="ac-score-row"><span>${h(name(id))}</span><input type="number" min="0" step="any" name="score:${h(id)}" data-score-student="${h(id)}" aria-label="${h(name(id))} 점수" placeholder="점수"/></label>`).join('')}</div><label><input name="first_attempt" type="checkbox" checked/>첫 응시 성적 (재시험은 보너스 제외)</label>`,'','<button class="primary" type="submit">입력한 점수 저장</button>');
  }
  function assessmentForm(i){return form(i&&i.body.category!=='단원평가'?'기존 평가 수정':'단원평가 기록','assessment',studentSelect(i?.student_id)+gradeFields(i?.body||{},i?.student_id||current())+input('평가명','title',i?.title||'')+input('시험일','day',i?.day||day,'date')+`<input type="hidden" name="category" value="${h(i?.body.category||'단원평가')}"/>`+`<div class="grid two">${input('취득 점수·정답 수','score',i?.body.score??'','number')}${input('만점·전체 문항 수','total',i?.body.total??100,'number')}</div>`+input('단원 (선택)','unit',i?.body.unit||'')+`<label><input name="first_attempt" type="checkbox" ${i?.body.first_attempt===false?'':'checked'}/>첫 응시 성적 (재시험은 보너스 제외)</label>`+area('메모','note',i?.body.note||''),i?.id||'');}
  function homeworkPanel(i){return form(h(i.title),'homework',`<p>${h(i.body.description||'')}</p><p>${badge(i.status)} ${h(i.body.feedback||'')}</p><div class="toolbar">${filesHtml(i.body.files)}</div>${staff()?area('보완할 내용','feedback',i.body.feedback||''):!parent()?fileInput():''}`,i.id,staff()?'<button name="intent" value="returned">보완 요청</button><button name="intent" value="checked" class="primary">검사 완료</button>':!parent()&&i.status!=='checked'?'<button class="primary" name="intent" value="submitted">사진 제출</button>':btn('닫기','close'));}
  function threadPanel(i, audience=parent()?'parent':'student'){
    if(i.kind==='question')audience=i.audience;
    const replies=rows('reply').filter(r=>r.body.thread===i.id&&r.audience===audience).sort((a,b)=>a.created_at.localeCompare(b.created_at));
    const message=rows(audience==='parent'?'parent_message':'student_message').find(r=>r.body.lesson_id===i.id);
    return form(i.kind==='lesson'?'알림장 · 소통':h(i.title),'reply',`<p class="notice-copy">${h(i.body.text||i.body.content||'')}</p>${i.kind==='lesson'?`<p>과제: ${h(i.body.assignment||'')}</p>${i.body.reflection?`<p>학생이 배운 점: ${h(i.body.reflection.learned||'')}</p>`:''}<p>${h(i.body.assessments||'')}</p><p class="notice-copy">${h(message?.body.text||'')}</p>`:''}<div>${filesHtml(i.body.files)}</div>${replies.map(r=>`<article class="ac-reply"><small>${h(replyAuthor(r))} · ${h(journalTime(r.created_at))}</small><p>${h(r.body.text)}</p></article>`).join('')}${staff()&&i.kind==='question'?`<div class="toolbar">${btn('내가 답변하기','claim',i.id)}${btn('AI 도움받기','ai-answer',i.id)}${btn('담당 강사에게 넘기기','handoff',i.id)}</div>`:''}`+area(parent()?'학원이나 선생님께 궁금하신 점을 편하게 남겨주세요.':'답변·추가 질문','text')+`<div class="ac-ai-result"></div><input type="hidden" name="audience" value="${h(audience)}"/>`,i.id,`<button class="primary">${staff()?'답변 보내기':'글 남기기'}</button>${i.kind==='question'?btn('이해했어요 · 해결','resolve',i.id):''}`);
  }
  async function polish(source,kind='parentMessage'){
    const {data,error}=await db.functions.invoke('ai-polish',{body:{source:kind==='parentMessage'?'작성 지침: 따뜻하게 공감하는 수학 교육 전문가의 부드러운 존댓말로 작성하세요. 수업에서 배운 내용과 학생의 느낌·깨달음, 선생님 관찰을 중심으로 작성하세요. 구체적인 교재·단원·페이지를 유지하세요. 과제와 마감일은 별도 과제란에 표시되므로 본문에 반복하거나 가정에 과제 확인을 요청하지 마세요. 기존 메시지 초안에 과제 안내가 있어도 제외하세요.  학생을 평가하거나 낙인찍지 마세요. 원문에 없는 칭찬·사실·계획은 만들지 마세요.\n\n'+source:source,kind}});
    if(error){let message=data?.error;try{const response=await error.context?.json();message=response?.error||response?.message||message;}catch{}throw new Error(message?`AI 작성 실패: ${message} · 입력 내용은 그대로 유지됩니다.`:'AI 서버에 연결하지 못했습니다. 잠시 후 다시 시도해주세요. 입력 내용은 그대로 유지됩니다.');}
    if(!data?.text)throw new Error(data?.error||'AI 응답이 비어 있습니다. 다시 시도해주세요.');return data.text;
  }
  async function rank(){if(parent()){rankings=[];return;}const {data,error}=await db.rpc('academy_ranking',{p_months:Number(rankMonths),p_start:rankStart||null,p_end:rankEnd||null});if(error)throw error;rankings=data||[];}
  // 연락처 1 번호가 같은 학생을 한 가족으로 묶어 학부모 계정을 일괄 생성·연결합니다.
  function autoFamilyPlan(){
    const linkOf=new Map(familyLinks.map(l=>[l.student_id,l.parent_id])),usedLogins=new Set(parentAccounts.map(p=>p.login_id)),groups=new Map(),skipped=[];
    for(const s of allStudents()){
      const digits=String(s.parentPhone||'').replace(/\D/g,'');
      if(!/^010\d{8}$/.test(digits)){skipped.push(`${s.name}: 연락처 1 번호 없음/형식 확인`);continue;}
      if(!groups.has(digits))groups.set(digits,[]);groups.get(digits).push(s);
    }
    const plan=[];
    for(const [digits,all] of groups){
      const existing=all.map(k=>linkOf.get(k.id)).find(Boolean),kids=all.filter(k=>!linkOf.has(k.id));
      if(!kids.length)continue;
      // 형제 중 이미 학부모 계정에 연결된 아이가 있으면 그 계정에 함께 연결
      if(existing){plan.push({name:(parentAccounts.find(p=>p.id===existing)?.name||'기존 학부모')+' (형제 추가)',parentId:existing,studentIds:[...familyLinks.filter(l=>l.parent_id===existing).map(l=>l.student_id),...kids.map(k=>k.id)]});continue;}
      const login=kids.map(k=>k.loginId).find(id=>id&&!usedLogins.has('parent:'+id));
      if(!login){skipped.push(`${kids.map(k=>k.name).join('·')}: 사용할 아이디 없음`);continue;}
      usedLogins.add('parent:'+login);
      plan.push({name:kids.map(k=>k.name).join('·')+' 어머님',loginId:login,password:digits.slice(3),studentIds:kids.map(k=>k.id)});
    }
    return {plan,skipped};
  }
  async function autoCreateFamilies(button){
    const {plan,skipped}=autoFamilyPlan();
    if(!plan.length){alert(['새로 만들 학부모 계정이 없습니다.',...skipped].join('\n'));return;}
    const created=plan.filter(p=>!p.parentId).length,kids=plan.reduce((n,p)=>n+p.studentIds.length,0);
    if(!confirm(`학부모 계정 ${created}개를 새로 만들고 학생 ${kids}명을 연결합니다${plan.length>created?` (기존 계정에 형제 추가 ${plan.length-created}건 포함)`:''}.\n비밀번호는 어머님 번호에서 010을 뺀 8자리입니다.\n진행할까요?`))return;
    const box=button.closest('.ac-auto-family');button.disabled=true;
    const status=document.createElement('p');status.className='muted small';box.append(status);
    let ok=0;const failed=[];
    for(const [i,p] of plan.entries()){
      status.textContent=`만드는 중… ${i+1} / ${plan.length}`;
      try{const {data,error}=await db.functions.invoke('academy-family',{body:p});if(error||data?.error)throw new Error(data?.error||error.message);ok++;}
      catch(err){failed.push(`${p.name}: ${err.message||err}`);}
    }
    await load();refresh();
    alert([`${ok}건 완료 (학부모 계정 만들기·연결)`,failed.length?`실패 ${failed.length}건:`:'',...failed,skipped.length?`건너뜀 ${skipped.length}건:`:'',...skipped].filter(Boolean).join('\n'));
  }
  function familiesPanel(parentId='',unlink=false){const linked=familyLinks.filter(l=>l.parent_id===parentId).map(l=>l.student_id);return form('가족 연결 · 앱 초대','family',`<p>학부모 계정은 학생 계정과 별도로 관리합니다. 연결된 자녀 중 누구의 아이디로든 학부모 주소에서 로그인할 수 있습니다.</p>`+(parentId?'':`<div class="ac-auto-family"><strong>학부모 계정 자동 만들기</strong><p class="muted small">학생 정보의 <b>연락처 1(어머님) 번호</b>가 같은 학생끼리 한 가족으로 묶어 학부모 계정을 한 번에 만들고 연결합니다. 아이디는 아이 아이디(형제 누구 것이든), 비밀번호는 <b>어머님 번호에서 010을 뺀 8자리</b>입니다. 이미 연결된 학생은 건너뜁니다.</p>${btn('전체 자동 만들기·연결','families-auto','','primary')}</div>`)+`<input type="hidden" name="parentId" value="${parentId}"/>`+(parentId?`<p>${h(parentAccounts.find(p=>p.id===parentId)?.name||'학부모')} · 자녀 연결 수정</p>`:input('학부모 이름','name')+input('학부모 계정 아이디','loginId')+input('초기 비밀번호 (4자 이상)','password','','password'))+`<label>연결할 자녀<select multiple name="children" size="8">${allStudents().map(s=>`<option value="${s.id}" ${!unlink&&linked.includes(s.id)?'selected':''}>${h(s.name)}</option>`).join('')}</select></label><p class="muted small">여러 자녀는 Command/Ctrl을 누르고 선택하세요.</p><div class="toolbar">${btn('강사 초대문 복사','invite','teacher')}${btn('학생 초대문 복사','invite','student')}${btn('학부모 초대문 복사','invite','parent')}</div>${parentAccounts.map(p=>`<div class="ac-line"><span>${h(p.name)} · ${familyLinks.filter(l=>l.parent_id===p.id).map(l=>h(name(l.student_id))).join(', ')}</span>${btn('연결 수정','family-edit',p.id)}</div>`).join('')}`);}
  function eventsPanel(){return form('학교 일정 확인','readonly',rows('school_event').map(i=>`<article class="home-notice"><strong>${h(i.title)}</strong><p>${i.day} · ${h(name(i.student_id))} · ${h(i.body.school)} ${h(i.body.grade)} ${h(i.body.classroom)}반</p><p>${h(i.body.text)}</p>${filesHtml(i.body.files)} ${badge(i.status)}${admin()&&i.status!=='approved'?btn('확정 · 달력 반영','approve-event',i.id):''}</article>`).join('')||empty('제출된 학교 일정이 없습니다.'),'',btn('닫기','close'));}
  async function click(e){
    const b=e.target.closest('[data-ac]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(busy)return;
    const a=b.dataset.ac,id=b.dataset.id,i=items.find(x=>x.id===id);
    if(['task','shared-task','reflection','question','assessment','assessment-batch','assessment-edit','school-event','progress','bulk-lesson','class-bulk-lesson','edit-lesson','assign','families'].includes(a))batchIds.clear();
    if(['pending-lesson','pending-bulk-lesson','pending-selected-lesson','pending-student-lesson','bulk-lesson','class-bulk-lesson','edit-lesson','reflection-lesson'].includes(a))pendingTargets=null;
    try{
      if(a==='student-info'){studentInfo(id);return;}
      if(a==='return-writing'){
        if(!canReturn(i))throw new Error('게시 또는 승인 전인 제출 기록만 반려할 수 있습니다.');
        const feedback=prompt(name(i.student_id)+' · '+i.day+' '+(i.body.period||'')+'\n학생이 다시 써야 할 내용을 적어주세요.', '오늘 공부한 단원과 쪽수, 어려웠던 문제 한 가지와 다시 풀 방법을 구체적으로 적어 주세요.');
        if(feedback===null)return;
        if(!feedback.trim())throw new Error('보완할 내용을 입력해주세요.');
        if(!confirm(name(i.student_id)+' 학생에게 반려할까요?'+(panel?' 저장하지 않은 일지 입력은 사라집니다.':'')+'\n'+feedback.trim()))return;
        busy=true;
        await save({...i,status:'returned',body:{...i.body,feedback:feedback.trim()}});
        reflectionSelection.delete(id);pendingTargets=null;panel='';batchIds.clear();refresh();return;
      }
      if(a==='photo-class'){if(!['admin','deputy','teacher'].includes(c().session?.role))return;panel='photo-class';await photoClass.open(day);return;}
      if(a==='pending-status'){
        if(!staff())return;const [sid,p,key]=JSON.parse(id),row=pendingRows().find(r=>r.studentId===sid&&r.sessions.some(s=>s.period===p));
        if(!row||!['attendance','homework_status','attitude'].includes(key))return;
        const linked=key==='attendance'?row.attendancePeriods.get(p):[p];
        const current=pendingStatusValues(sid,p)[key];
        const next=linked.some(other=>pendingStatusValues(sid,other)[key]!==current)?'present':nextRosterStatus(key,current);
        for(const other of linked)updatePending(sid,other,key,next);
        pendingStatusMessage='상태 변경은 아직 저장되지 않았습니다.';refresh();return;
      }
      if(a==='pending-status-save'){await savePendingStatusRows();return;}
      if(a==='pending-select-all'){pendingRows().forEach(row=>pendingSelection.add(row.studentId));refresh();return;}
      if(a==='pending-select-clear'){pendingSelection.clear();refresh();return;}
      if(a==='pending-selected-lesson'){openPendingSelection(pendingSelection);refresh();return;}
      if(a==='pending-student-lesson'){openPendingSelection(new Set([id]));refresh();return;}
      if(a==='close'){pendingTargets=null;panel='';batchIds.clear();clearTimeout(draftTimer);refresh();return;}
      if(a==='reload'){await load();refresh();return;}
      if(a==='task-history'){panel=taskHistory(id==='true');refresh();return;}
      if(a==='task-add-toggle'){if(taskFormOpen.has(id)||taskDrafts[id]?.titles){taskFormOpen.delete(id);delete taskDrafts[id];}else taskFormOpen.add(id);refresh();if(taskFormOpen.has(id))setTimeout(()=>document.querySelector(`.ac-quick-task[data-shared="${id}"] textarea`)?.focus(),0);return;}
      if(a==='task-archive'||a==='task-restore'){busy=true;b.disabled=true;const r=await db.rpc('academy_archive_task',{p_id:id,p_expected:i.updated_at,p_restore:a==='task-restore'});if(r.error)throw r.error;await load();if(a==='task-restore')panel='';refresh();return;}
      if(a==='journal-day'){journalDay=id;journalMonth=id.slice(0,7);refresh();return;}
      if(a==='journal-today'){journalDay=date();journalMonth=journalDay.slice(0,7);refresh();return;}
      if(a==='journal-prev'||a==='journal-next'){const [y,m]=journalMonth.split('-').map(Number);journalMonth=new Date(Date.UTC(y,m-1+(a==='journal-next'?1:-1),1)).toISOString().slice(0,7);refresh();return;}
      if(a==='child'){student=id;refresh();return;}
      if(a==='period'){period=id;selected.clear();refresh();return;}
      if(a==='clear'){selected.clear();refresh();return;}
      if(a==='select-class'){classLessonStudents().filter(x=>x.period===period).forEach(x=>selected.add(x.studentId));refresh();return;}
      if(a==='day'){day=id;selected.clear();pendingSelection.clear();pendingTargets=null;await load();refresh();return;}
      if(a==='prev-month'||a==='next-month'){const [y,m]=month.split('-').map(Number);const d=new Date(y,m-1+(a==='next-month'?1:-1),1);month=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;refresh();return;}
      if(a==='comment-view'){commentFilter='all';commentSearch='';refresh();document.getElementById('comment-'+id)?.scrollIntoView({block:'center',behavior:'smooth'});return;}
      if(a==='required-teacher'||a==='required-director'){const result=await db.rpc('academy_acknowledge_source',{p_source:id,p_director:a==='required-director'});if(result.error)throw result.error;await load();refresh();return;}
      if(a==='comment-check'||a==='comment-director'){
        const result=await db.rpc('academy_check_comment',{p_comment:id,p_director:a==='comment-director'});if(result.error)throw result.error;await load();refresh();return;
      }
      if(a==='comment-reply'){batchIds.clear();panel=form(i.audience==='parent'?'학부모 글에 답글':'학생 글에 답글','comment-reply',`<p class="notice-copy">${h(i.body.text||'')}</p>`+area('답글','text'),id);}
      if(a==='password')panel=form('비밀번호 변경','password',input('새 비밀번호 (4자 이상)','password','','password')+input('새 비밀번호 확인','confirm','','password'));
      if(a==='task'||a==='shared-task')panel=taskForm(a==='shared-task');
      if(['reflection','reflection-session','reflection-date'].includes(a)){
        if(parent()||staff())return;
        clearTimeout(draftTimer);
        reflectionDay=a==='reflection-date'?id.slice(0,10):date();
        if(!/^\d{4}-\d{2}-\d{2}$/.test(reflectionDay)||reflectionDay>date())throw new Error('오늘 또는 지난 날짜를 선택해주세요.');
        period=a==='reflection-session'?id:a==='reflection-date'?id.slice(11):'';
        const result=await db.rpc('academy_lesson_sessions',{p_day:reflectionDay});if(result.error)throw result.error;
        reflectionSessions=(result.data||[]).filter(s=>s.student_id===uid()).map(s=>({period:s.period}));
        if(!period)period=reflectionSessions[0]?.period||rows('reflection').find(r=>r.student_id===uid()&&r.day===reflectionDay)?.body.period||'오늘 수업';
        panel=reflectionForm();
      }
      if(a==='weekly-print'){openWeeklyJournal({db,state:c().state,session:c().session,defaultDay:day});return;}
      if(a==='homework')panel=homeworkPanel(i);
      if(a==='question')panel=form(parent()?'학원·선생님께 문의':'사진으로 질문하기','question',studentSelect()+input('제목','title')+area('어디가 궁금한가요?','text')+fileInput());
      if(a==='thread'||a==='lesson')panel=threadPanel(i);
      if(a==='review-thread'){const thread=i.kind==='reply'?items.find(t=>t.id===i.body.thread):i;if(!thread)throw new Error('대화 원본을 찾을 수 없습니다.');panel=threadPanel(thread,i.audience);}
      if(a==='grade-add'){
        const grade=document.querySelector('[data-add-grade]')?.value;
        if(!staff()||!schoolGrades.includes(grade))return;
        const id=current();const added=extraGrades(id);if(!added.includes(grade))added.push(grade);
        try{localStorage.setItem(gradePreferenceKey(id),JSON.stringify(added));}catch{}
        const pending=[...document.querySelectorAll('[data-school-score]')].map(el=>({grade:el.dataset.grade,term:el.dataset.term,slot:el.dataset.slot,value:el.value}));
        const examDay=document.querySelector('[name="exam_day"]')?.value;
        refresh();
        for(const el of document.querySelectorAll('[data-school-score]')){const prior=pending.find(x=>x.grade===el.dataset.grade&&x.term===el.dataset.term&&x.slot===el.dataset.slot);if(prior)el.value=prior.value;}
        const dateInput=document.querySelector('[name="exam_day"]');if(dateInput&&examDay)dateInput.value=examDay;
        return;
      }
      if(a==='grades-open'||a==='grades-current'){
        document.querySelectorAll('.ac-grade-section').forEach(el=>{el.open=a==='grades-open'||el.dataset.grade===schoolGrade();});return;
      }
      if(a==='assessment-slot'){
        batchIds.clear();const [g,term,key]=id.split('|');
        panel=assessmentForm({student_id:current(),day,title:g+' '+term+'학기 '+(key+'단원'),body:{school_grade:g,term,unit_no:key,category:'단원평가',total:100}});
      }
      if(a==='assessment-batch')panel=assessmentBatchForm();
      if(a==='assessment'||a==='assessment-edit')panel=assessmentForm(i);
      if(a==='families')panel=familiesPanel();
      if(a==='family-edit')panel=familiesPanel(id);
      if(a==='families-auto'){if(!admin())return;await autoCreateFamilies(b);return;}
      if(a==='family-unlink')panel=familiesPanel(id,true);
      if(a==='makeup-new'||a==='makeup-edit'){
        if(!admin())return;batchIds.clear();panel=makeupForm(a==='makeup-edit'?c().state.academicEvents.find(e=>e.id===id&&e.type==='보충'):null);
      }
      if(a==='makeup-preset'){const f=b.closest('form');[f.elements.start.value,f.elements.end.value]=id.split('|');return;}
      if(a==='makeup-select'||a==='makeup-clear'){const f=b.closest('form');f.querySelectorAll('[data-makeup-option]').forEach(el=>{if(a==='makeup-clear'||!el.hidden)el.querySelector('input').checked=a==='makeup-select';});updateMakeupPicker(f);return;}
      if(a==='makeup-cancel'){
        if(!admin())return;const event=c().state.academicEvents.find(e=>e.id===id&&e.type==='보충');if(!event)return;
        panel=form('보충 취소 확인','makeup-cancel',`<p>${h(event.startDate)} · ${h(event.title)}</p>${makeupCopy(event)}<p>이 보충 일정을 캘린더에서 제외합니다.</p>`,id,'<button type="submit" class="danger">보충 일정 취소</button>');
      }
      if(a==='school-events')panel=eventsPanel();
      if(a==='school-event')panel=form('학교 일정 올리기','school_event',studentSelect()+input('일정 제목','title')+input('날짜','day',day,'date')+input('학교','school')+input('학년','grade')+input('반','classroom')+select('범위','scope',[['student','개인'],['class','학교 반'],['grade','학교 학년'],['school','학교 전체']],'class')+area('평가 범위·안내','text')+fileInput());
      if(a==='progress')panel=form('과정별 교재·진도','progress',studentSelect(i?.student_id)+input('교재 (판본 포함)','title',i?.title||'')+select('학습 구분','track',[['현행','현행'],['선행','선행'],['복습','복습']],i?.body.track||'현행')+input('과정 (예: 중2, 공통수학1)','course',i?.body.course||'')+input('단원·페이지','unit',i?.body.unit||'')+select('학습 단계','stage',['학습 중','개념 학습','기본 문제','심화 문제','복습','완료'].map(x=>[x,x]),i?.body.stage||'개념 학습')+input('이해도·복습 필요 사항','understanding',i?.body.understanding||''),i?.id||'');
      if(a==='reflections-all'){visibleReflections().filter(r=>r.status!=='draft'&&r.status!=='returned'&&!reflectionPublished(r)).forEach(r=>reflectionSelection.add(r.id));refresh();return;}
      if(a==='reflections-clear'){reflectionSelection.clear();refresh();return;}
      if(a==='reflections-batch'){
        if(!staff())return;
        reflectionBatch=visibleReflections().filter(r=>reflectionSelection.has(r.id)&&r.status!=='draft'&&r.status!=='returned'&&!reflectionPublished(r)).map(r=>r.id);
        if(!reflectionBatch.length)throw new Error('학생 수업기록을 먼저 체크해주세요.');
        batchIds.clear();panel=reflectionBatchForm();
      }
      if(a==='pending-lesson'){
        if(!staff())return;
        const [sid,p]=JSON.parse(id);
        if(!lessonStudents().some(s=>s.studentId===sid&&s.period===p))throw new Error('배정된 수업을 확인해주세요.');
        batchIds.clear();period=p;selected=new Set([sid]);
        const draft=rows('lesson_draft').find(r=>r.student_id===sid&&r.day===day&&r.body.period===p);
        panel=lessonForm(draft,findLessonReflection(items,sid,day,p));
      }
      if(a==='pending-bulk-lesson'){
        if(!staff())return;
        const [p,teacherIds]=JSON.parse(id);
        const pending=pendingLessonSessions(lessonStudents(),items,c().state.records||[],day);
        const group=pendingLessonGroups(pending,c().state.teachers).find(g=>g.period===p)?.teacherGroups.find(g=>JSON.stringify(g.teacherIds)===JSON.stringify(teacherIds));
        if(!group?.sessions.length)throw new Error('작성 대상이 바뀌었습니다. 목록을 새로고침해주세요.');
        batchIds.clear();period=p;selected=new Set(group.sessions.map(s=>s.studentId));panel=lessonForm();
      }
      if(a==='bulk-lesson'){if(!selected.size)throw new Error('학생을 먼저 선택해주세요.');panel=lessonForm();}
      if(a==='class-bulk-lesson'){
        const classIds=classLessonStudents().filter(s=>s.period===period).map(s=>s.studentId);
        if(!classIds.length)throw new Error('현재 시간대에 배정된 학생이 없습니다.');
        selected=new Set(classIds);panel=lessonForm();
      }
      if(a==='edit-lesson')panel=lessonForm(i);
      if(a==='reflection-lesson'){
        if(!staff()||!i||i.kind!=='reflection'||i.status==='draft')return;
        batchIds.clear();day=i.day;period=i.body.period||'';selected=new Set([i.student_id]);
        const existing=rows('lesson_draft').find(r=>r.student_id===i.student_id&&r.day===i.day&&r.body.reflection_id===i.id);
        panel=lessonForm(existing,i);
      }
      if(a==='assign'){if(!selected.size)throw new Error('학생을 먼저 선택해주세요.');panel=form('선택 학생에게 과제 출제','assign',`<p>${[...selected].map(name).map(h).join(', ')}</p>`+input('과제 제목·범위','title')+area('안내','description')+`<label class="ac-due-choice"><span><input type="checkbox" data-ac-custom-due/> 마감일 직접 지정</span><small>기본: 다음 수업 전까지</small><input type="datetime-local" name="due" aria-label="과제 지정 마감일" disabled hidden/></label>`+'<label><input name="extra" type="checkbox"/>추가 학습지 (검사 완료 시 1점)</label>');}
      if(a==='reflection-review')panel=form('학생 수업기록 확인·수정','reflection-review',`<p>${h(name(i.student_id))} · ${h(i.day)} · ${h(i.body.period||'')}</p><p class="muted small">선생님이 문구를 수정할 수 있습니다. 수정 전 내용은 DB 이력에 보관되며, 연결된 미게시 일지 초안에도 반영됩니다.</p>`+input('교재','material',i.body.material)+input('단원','unit',i.body.unit)+input('페이지','pages',i.body.pages)+input('학습지·문항 수','worksheets',i.body.worksheets)+area('오늘 알게 된 것','learned',i.body.learned)+area('오늘의 과제','assignment',i.body.assignment)+area('느낀 점·어려웠던 점','feeling',i.body.feeling)+area('수정 요청·피드백','feedback',i.body.feedback),i.id,'<button name="intent" value="edit" class="primary">수정 저장</button>'+(canReturn(i)?'<button name="intent" value="returned">학생에게 반려</button>':'')+'<button name="intent" value="approved">수정 저장·하원 승인</button>');
      if(a==='attitude')panel=form('출결·수업태도','attitude',select('수업태도','attitude',['적극 참여','보통','집중 도움 필요'].map(x=>[x,x]),'보통')+area('직원 내부 메모','note'),id);
      if(a==='handoff')panel=form('담당 강사에게 넘기기','handoff',select('담당 강사','assignee',c().state.teachers.filter(t=>t.active).map(t=>[t.id,t.name]),i.assignee_id),id);
      if(a==='history'){if(!staff())return;panel=learningHistory(id);}
      if(a==='invite'){
        const base=new URL('.',location.href);if(/\/(teacher|student|parent)\/$/.test(base.pathname))base.pathname=base.pathname.replace(/(teacher|student|parent)\/$/,'');
        if(['localhost','127.0.0.1'].includes(base.hostname))throw new Error('외부에서 접속할 운영 주소에 배포한 후 초대문을 복사해주세요.');
        const url=new URL(id+'/',base).href;await navigator.clipboard.writeText(`안녕하세요, 독수리수학입니다.\n${id==='parent'?'자녀의 알림장과 학습기록을 확인하고 선생님과 소통해주세요.':'독수리수학 학습 알림장에 초대합니다.'}\n접속: ${url}\n아이디와 비밀번호는 안내받으신 계정 정보를 입력해주세요.`);alert('초대문을 복사했습니다.');return;
      }
      if(a==='file'){const {data,error}=await db.storage.from('academy-private').createSignedUrl(id,300);if(error)throw error;window.open(data.signedUrl,'_blank','noopener');return;}
      if(a==='polish-form'){
        const f=b.closest('form'),el=f.elements.parent_message;const src=lessonAISource(Object.fromEntries(new FormData(f)));if(!src)throw new Error('수업 내용이나 메시지를 먼저 작성해주세요.');
        const status=f.querySelector('.ac-ai-result'),buttons=[...f.querySelectorAll('button[type="submit"]')];
        b.disabled=true;buttons.forEach(x=>x.disabled=true);status.textContent='AI가 문장을 다듬고 있습니다…';
        try{const result=await polish(src);if(!f.isConnected)return;el.value=result;el.focus();el.scrollIntoView({block:'center',behavior:'smooth'});status.textContent='AI 수정안을 학부모님께 드리는 글에 넣었습니다. 확인·수정 후 게시하기를 눌러주세요. 아직 게시되지 않았습니다.';}
        catch(err){status.textContent='AI 다듬기에 실패했습니다. 작성한 내용은 유지됩니다.';throw err;}
        finally{b.disabled=false;buttons.forEach(x=>x.disabled=false);}return;
      }
      if(a==='apply-polish'){const f=b.closest('form');f.elements.parent_message.value=f.elements.ai_result.value;return;}
      if(a==='ai-answer'){
        b.disabled=true;const {data,error}=await db.functions.invoke('academy-ai',{body:{questionId:id}});if(error||!data?.text)throw new Error(data?.error||'AI 응답을 받지 못했습니다.');
        const f=b.closest('form');f.elements.text.value=data.text;f.querySelector('.ac-ai-result').textContent='AI 초안입니다. 풀이를 확인하고 답변 보내기를 눌러주세요.';b.disabled=false;return;
      }
      const mutations=['task-complete','task-next','task-back','attendance','clinic','claim','resolve','approve-event','ranking','rank-export'];
      if(mutations.includes(a)){
        busy=true;b.disabled=true;
        if(a.startsWith('task-')){const ss=['todo','doing','done'];await moveTask(i.id,a==='task-complete'?'done':ss[ss.indexOf(i.status)+(a==='task-next'?1:-1)]);}
        if(a==='attendance'){
          const [sid,st]=id.split(':'),forDay=day;
          const linked=pairedPeriods(lessonStudents(),sid,period);
          if(linked.length===2){
            for(const p of linked)await saveAttendanceOnly(sid,p,forDay,st);
          }else{
            const old=rows('attendance').find(r=>r.student_id===sid&&r.day===forDay&&r.body.period===period);
            await save({...old,kind:'attendance',student_id:sid,day:forDay,status:st,body:{...old?.body,period}});
          }
        }
        if(a==='clinic')await save({...i,body:{...i.body,clinic:true}});
        if(a==='claim')await save({...i,assignee_id:uid(),status:'answering'});
        if(a==='resolve')await save({...i,status:'resolved'});
        if(a==='approve-event')await save({...i,status:'approved'});
        if(a==='ranking'||a==='rank-export')await rank();
        if(a==='rank-export'){const csv='그룹,순위,학생,점수\n'+rankings.filter(r=>r.place<=5).map(r=>[r.school_group,r.place,r.display_name,r.total].map(v=>'"'+String(v).replace(/^[=+@-]/,"'").replaceAll('"','""')+'"').join(',')).join('\n');const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download=`시상순위-${date()}.csv`;link.click();URL.revokeObjectURL(url);}
        if(a==='approve-event')panel=eventsPanel();else if(a==='claim'||a==='resolve')panel=threadPanel(items.find(x=>x.id===id));
        await load();
      }
      refresh();
      const f=document.querySelector('[data-ac-form="reflection"]');if(f&&!items.some(x=>x.id===f.dataset.id&&x.status==='returned')){try{const local=JSON.parse(localStorage.getItem(draftKey('reflection'))||'null');if(local)for(const [k,v]of Object.entries(local))if(f.elements[k])f.elements[k].value=v;}catch{}}
    }catch(err){alert(err.message||String(err));b.disabled=false;}finally{busy=false;}
  }
  async function submit(e){
    const f=e.target.closest('[data-ac-form]');if(!f)return;e.preventDefault();e.stopImmediatePropagation();if(busy)return;
    const kind=f.dataset.acForm,id=f.dataset.id,old=items.find(x=>x.id===id),d=Object.fromEntries(new FormData(f)),intent=e.submitter?.value||'save',status=f.querySelector('.ac-form-status');
    busy=true;f.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent='저장 중…';
    try{
      if(!ready)throw new Error('새 기능의 서버 연결 후 저장할 수 있습니다.');
      if(kind==='password'){if(d.password.trim().length<4||d.password!==d.confirm)throw new Error('4자 이상 비밀번호와 확인값을 맞춰주세요.');const {error}=await db.auth.updateUser({password:authPassword(d.password)});if(error)throw error;const done=await db.rpc('complete_password_change');if(done.error)throw done.error;c().session.mustChangePassword=false;}
      if(kind==='task'){
        const titles=d.titles.split('\n').map(t=>t.trim()).filter(Boolean);if(!titles.length)throw new Error('할 일을 입력해주세요.');
        if(d.repeat!=='none'&&(!d.due||!d.repeat_end))throw new Error('반복 업무는 첫 마감일과 종료일을 지정해주세요.');
        const dates=[d.due||day];
        if(d.repeat!=='none'){
          const start=new Date(d.due+'T12:00:00'),end=new Date(d.repeat_end+'T12:00:00');if(end<start||end-start>366*86400000)throw new Error('반복 기간은 시작일부터 최대 1년입니다.');
          dates.length=0;for(let t=new Date(start);t<=end;t.setDate(t.getDate()+1)){
            const dt=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
            const closed=c().state.academicEvents.some(x=>['휴원','공휴일'].includes(x.type)&&x.startDate<=dt&&x.endDate>=dt);
            if(!closed&&(d.repeat==='daily'||d.repeat==='weekly'&&t.getDay()===start.getDay()||d.repeat==='monthly'&&t.getDate()===start.getDate()))dates.push(dt);
          }
        }
        const batch=requestId('task-batch');let done=0;
        for(const [idx,title]of titles.entries())for(const dt of dates){await save({id:requestId('task:'+idx+':'+dt),kind:'task',title,day:d.repeat==='none'?date():dt,assignee_id:d.assignee,audience:d.shared==='true'?'staff':'private',due_at:d.due?new Date(dt+'T23:59:00+09:00').toISOString():null,status:'todo',body:{priority:d.priority==='urgent'?'high':d.priority,urgent:d.priority==='urgent',project:d.project,repeat:d.repeat,template:batch+':'+idx}});done++;status.textContent=`${done}개 저장됨`;}
      }
      if(kind==='assign')for(const sid of selected){await save({id:requestId('homework:'+sid),kind:'homework',student_id:sid,title:d.title,day,status:'assigned',due_at:d.due?new Date(d.due+':00+09:00').toISOString():null,body:{description:d.description,extra:d.extra==='on'}});}
      if(kind==='homework'){
        const files=staff()?old.body.files:[...old.body.files||[],...await upload(f)];
        await save({...old,status:intent,body:{...old.body,files,feedback:staff()?d.feedback:old.body.feedback}});
      }
      if(kind==='reflection'){clearTimeout(draftTimer);
        if(old?.status==='returned'&&(intent!=='submitted'||['learned','assignment','feeling'].every(k=>String(d[k]||'').trim()===String(old.body[k]||'').trim())))throw new Error('선생님 요청에 맞게 내용을 고친 후 다시 제출해주세요.');
        if(intent!=='draft'&&['learned','assignment','feeling'].some(key=>!String(d[key]||'').trim()))throw new Error('세 칸을 모두 써주세요. 숙제가 없다면 없음이라고 적어주세요.');await save({...old,kind:'reflection',student_id:uid(),day:d.record_day,title:'수업 기록',status:intent,body:{...old?.body,...d}});localStorage.removeItem(draftKey('reflection'));}
      if(kind==='reflection-review'){
        if(intent==='returned'&&(!canReturn(old)||!d.feedback.trim()))throw new Error('반려 가능한 기록인지 확인하고 보완할 내용을 입력해주세요.');
        if(old?.status==='returned'&&intent==='approved')throw new Error('학생이 다시 제출한 후 승인해주세요.');
        if(!staff())throw new Error('직원만 수정할 수 있습니다.');await save({...old,status:intent==='edit'?old.status:intent,body:{...old.body,...Object.fromEntries(['material','unit','pages','worksheets','learned','assignment','feeling','feedback'].map(k=>[k,d[k]??old.body[k]??'']))}});}
      if(kind==='attitude'){const att=rows('attendance').find(i=>i.student_id===id&&i.day===day&&i.body.period===period);await save({...att,kind:'attendance',student_id:id,day,status:att?.status||'unmarked',body:{...att?.body,period,attitude:d.attitude,note:d.note}});}
      if(kind==='school-scores'){
        const edits=[...f.querySelectorAll('[data-school-score]')].filter(el=>el.value!==el.dataset.original);
        if(!edits.length)throw new Error('변경한 점수가 없습니다.');
        if(!d.exam_day)throw new Error('새 기록 시험일을 입력해주세요.');
        for(const el of edits){if(el.value===''||!Number.isFinite(Number(el.value))||Number(el.value)<0||Number(el.value)>Number(el.max))throw new Error('점수는 0점부터 만점 사이로 입력해주세요. 기존 점수를 빈칸으로 지울 수는 없습니다.');}
        for(const el of edits){
          const {grade:g,term,slot,record}=el.dataset;
          const old=items.find(r=>r.id===record);
          await save({...old,id:old?.id||requestId('school-score:'+f.dataset.student+':'+g+':'+term+':'+slot),kind:'assessment',student_id:f.dataset.student,day:old?.day||d.exam_day,title:old?.title||`${g} ${term}학기 ${slot}단원`,status:'recorded',body:{...old?.body,school_grade:g,term,unit_no:slot,category:'단원평가',score:Number(el.value),total:old?.body.total??100,first_attempt:old?.body.first_attempt??true}});
          el.dataset.original=el.value;
        }
      }
      if(kind==='assessment-batch'){
        if(!d.title.trim()||!d.day)throw new Error('평가명과 시험일을 입력해주세요.');
        const total=Number(d.total);
        if(!Number.isFinite(total)||total<=0)throw new Error('만점은 0보다 크게 입력해주세요.');
        const scores=[...f.querySelectorAll('[data-score-student]')].filter(el=>el.value.trim()!=='').map(el=>({id:el.dataset.scoreStudent,score:Number(el.value)}));
        if(!scores.length)throw new Error('학생 점수를 한 명 이상 입력해주세요.');
        if(scores.some(x=>!Number.isFinite(x.score)||x.score<0||x.score>total))throw new Error('점수는 0점부터 만점 사이로 입력해주세요.');
        let saved=0;
        for(const x of scores){
          const recordId=requestId('assessment:'+x.id);
          const existing=items.find(i=>i.id===recordId);
          await save({...existing,id:recordId,kind:'assessment',student_id:x.id,day:d.day,title:d.title.trim(),status:'recorded',body:{...existing?.body,category:'단원평가',unit:d.unit.trim(),school_grade:d.school_grade,term:d.term,unit_no:d.unit_no,score:x.score,total,first_attempt:d.first_attempt==='on'}});
          saved++;status.textContent=`${saved}/${scores.length}명 저장됨`;
        }
      }
      if(kind==='assessment'){if(!d.title.trim())throw new Error('평가명을 입력해주세요.');await save({...old,kind:'assessment',student_id:d.student_id,day:d.day,title:d.title,status:'recorded',body:{...old?.body,...d,category:old?.body.category||'단원평가',score:Number(d.score),total:Number(d.total),first_attempt:d.first_attempt==='on'}});}
      if(kind==='progress')await save({...old,kind:'progress',student_id:d.student_id,title:d.title,day,status:'active',body:d});
      if(kind==='makeup'){
        if(!admin())throw new Error('보충 등록은 관리자만 가능합니다.');
        const ids=[...new Set(new FormData(f).getAll('makeupStudent'))];
        if(!/^\d{4}-\d{2}-\d{2}$/.test(d.day)||!d.title.trim()||!d.start||!d.end||d.end<=d.start)throw new Error('날짜·수업명과 시작/종료 시간을 확인해주세요.');
        if(!ids.length||ids.some(id=>!allStudents().some(st=>st.id===id)))throw new Error('학생을 한 명 이상 선택해주세요.');
        const payload={title:d.title.trim(),start_date:d.day,end_date:d.day,type:'보충',visibility:'내부',note:JSON.stringify({version:1,start:d.start,end:d.end,studentIds:ids})};
        const query=db.from('academic_events');
        const result=id?await query.update(payload).eq('id',id).eq('type','보충').select('id'):await query.upsert({...payload,id:requestId('makeup')}).select('id');
        if(result.error)throw result.error;if(!result.data?.length)throw new Error('일정이 변경되었거나 저장 권한이 없습니다.');
        day=d.day;month=d.day.slice(0,7);
      }
      if(kind==='makeup-cancel'){
        if(!admin())throw new Error('관리자만 취소할 수 있습니다.');
        const result=await db.from('academic_events').update({type:'보충취소'}).eq('id',id).eq('type','보충').select('id');if(result.error)throw result.error;if(!result.data?.length)throw new Error('취소할 일정이 없습니다.');
      }
      if(kind==='school_event')await save({id:requestId('school_event'),kind:'school_event',student_id:d.student_id,title:d.title,day:d.day,status:'submitted',body:{...d,files:await upload(f)}});
      if(kind==='question')await save({id:requestId('question'),kind:'question',student_id:d.student_id,title:d.title,day,status:'open',audience:parent()?'parent':'student',body:{text:d.text,files:await upload(f)}});
      if(kind==='comment-reply'){
        if(!d.text.trim())throw new Error('답글을 입력해주세요.');
        await save({id:requestId('comment-reply:'+old.id),kind:'reply',student_id:old.student_id,title:'소통 답글',day:date(),status:'sent',audience:old.audience,body:{thread:old.kind==='question'?old.id:old.body.thread,in_reply_to:old.id,text:d.text.trim()}});
        const question=old.kind==='question'?old:items.find(i=>i.id===old.body.thread&&i.kind==='question');
        if(question&&staff())await save({...question,status:'answered',assignee_id:uid()});
      }
      if(kind==='reply'){
        if(!d.text.trim())throw new Error('내용을 입력해주세요.');await save({id:requestId('reply:'+old.id),kind:'reply',student_id:old.student_id,title:'답글',day,status:'sent',audience:d.audience,body:{thread:old.id,text:d.text,author_name:c().session.name}});
        parentCommentDrafts.delete(old.id);
        if(staff()&&old.kind==='question')await save({...old,status:'answered',assignee_id:uid()});
      }
      if(kind==='handoff')await save({...old,assignee_id:d.assignee,status:'open'});
      if(kind==='reflection-batch'){
        if(!staff())throw new Error('직원만 작성할 수 있습니다.');
        const errors=[], completed=[];
        for(const rid of reflectionBatch){
          try {
            const r=visibleReflections().find(x=>x.id===rid&&x.status!=='draft');
            if(!r||r.status==='returned')throw new Error('재제출 여부를 확인해주세요.');
            const linked=rows('lesson_draft').find(x=>x.student_id===r.student_id&&x.body.reflection_id===rid);
            if(linked&&linked.status!=='draft'){reflectionSelection.delete(rid);completed.push(rid);continue;} // 이미 게시된 일지는 건너뜀
            const attendance=rows('attendance').find(x=>x.student_id===r.student_id&&x.day===r.day&&x.body.period===r.body.period);
            const assessments=rows('assessment').filter(x=>x.student_id===r.student_id&&x.day===r.day).map(x=>`${x.title}: ${x.body.score}/${x.body.total} (${x.body.percent}%)`).join('\n');
            const body={...reflectionLessonBody(r.body),...linked?.body,reflection_id:r.id,reflection:r.body,period:r.body.period||'',attendance:attendance?.status||'',attitude:attendance?.body.attitude||'',assessments,keywords:d['keywords:'+rid]||'',parent_message:d['parent_message:'+rid]||''};
            if(intent==='ai-draft')body.parent_message=await polish(lessonAISource(body));
            await save({...linked,id:linked?.id||requestId('reflection-lesson:'+rid),kind:'lesson_draft',student_id:r.student_id,title:linked?.title||'오늘 수업',day:r.day,status:'draft',audience:'staff',body});
            completed.push(rid);reflectionSelection.delete(rid);
            status.textContent=`${completed.length}/${reflectionBatch.length}건 초안 저장 완료`;
          }catch(err){errors.push(`${name(items.find(x=>x.id===rid)?.student_id)}: ${err.message}`);}
        }
        reflectionBatch=reflectionBatch.filter(id=>!completed.includes(id));
        if(errors.length)throw new Error(`저장 ${completed.length}건 · 실패 ${errors.length}건. 다시 저장하면 실패한 항목만 처리합니다.\n${errors.join('\n')}`);
        alert(`${completed.length}건의 학생별 일지 초안을 저장했습니다. 학부모님께는 아직 게시되지 않았습니다.`);
      }
      if(kind==='lesson'){
        if(!['draft','publish'].includes(intent))throw new Error('AI 수정안을 확인한 뒤 초안 저장 또는 게시하기를 선택해주세요.');
        const bulk=d.bulk_mode==='1';
        const ids=old?[old.student_id]:bulk?[...new Set(new FormData(f).getAll('lessonStudent'))]:[...selected];
        if(!ids.length)throw new Error('학생을 한 명 이상 선택해주세요.');
        if(!old&&ids.some(sid=>!selected.has(sid)))throw new Error('작성 대상 학생을 다시 확인해주세요.');
        const targets=pendingTargets?pendingTargets.filter(t=>ids.includes(t.studentId)):ids.map(studentId=>({studentId,period:old?.body.period||period}));
        const results=[];for(const target of targets){
          const sid=target.studentId;
          try{
            const lessonDay=old?.day||day, lessonPeriod=target.period;
            if(bulk&&rows('lesson').some(x=>x.student_id===sid&&x.day===lessonDay&&x.body.period===lessonPeriod&&x.status==='published')){results.push(`${name(sid)}: 이미 게시됨 · 건너뜀`);continue;}
            const reflection=findLessonReflection(items,sid,lessonDay,lessonPeriod,pendingTargets?'':d.reflection_id||old?.body.reflection_id);
            if(reflection?.status==='returned')throw new Error('학생이 다시 제출한 후 작성해주세요.');
            const assessments=rows('assessment').filter(r=>r.student_id===sid&&r.day===lessonDay).map(r=>`${r.title}: ${r.body.score}/${r.body.total} (${r.body.percent}%)`).join('\n');
            const attendance=rows('attendance').find(a=>a.student_id===sid&&a.day===lessonDay&&a.body.period===lessonPeriod);
            const linked=old||rows('lesson_draft').find(x=>x.student_id===sid&&x.day===lessonDay&&x.status==='draft'&&(reflection?x.body.reflection_id===reflection.id:x.body.period===lessonPeriod));
            const priorStatus=pendingStatusValues(sid,lessonPeriod,lessonDay);
            const statusValues=lessonStatusForStudent(d,sid,priorStatus);
            const common=!bulk&&ids.length===1?d:Object.fromEntries(Object.entries(d).filter(([key,v])=>!key.includes(':')&&String(v).trim()));
            const individual=d['individual:'+sid]==='on'?Object.fromEntries(['content','assignment','parent_message'].map(key=>[key,d[key+':'+sid]||'']).filter(([,value])=>value.trim())):{};
            const lessonBody=bulk?mergeClassLessonBody(common,linked?.body,reflection?.body,individual):{...reflectionLessonBody(reflection?.body),...linked?.body,...common};
            const body={...lessonBody,...statusValues,period:lessonPeriod,reflection_id:reflection?.id||null,reflection:reflection?.body||null,assessments};
            if(statusValues.attendance||statusValues.attitude){await save({...attendance,id:attendance?.id||requestId('attendance:'+sid+':'+lessonDay+':'+lessonPeriod),kind:'attendance',student_id:sid,day:lessonDay,status:statusValues.attendance||attendance?.status||'unmarked',body:{...attendance?.body,period:lessonPeriod,attitude:statusValues.attitude||attendance?.body.attitude||'',homework_status:statusValues.homework_status||attendance?.body.homework_status||''}});}
            if(lessonDay===day&&statusValues.attendance){
              const pending=pendingLessonSessions(lessonStudents(),items,c().state.records||[],day);
              const partner=pairedPeriods(pending,sid,lessonPeriod).find(p=>p!==lessonPeriod);
              if(partner&&!targets.some(t=>t.studentId===sid&&t.period===partner)){
                const other=pendingStatusValues(sid,partner).attendance;
                if(other===statusValues.attendance||statusValues.attendance!==priorStatus.attendance)
                  await saveAttendanceOnly(sid,partner,lessonDay,statusValues.attendance);
              }
            }
            const saved=await save({...linked,id:linked?.id||requestId('lesson:'+sid+':'+lessonDay+':'+lessonPeriod),kind:'lesson_draft',student_id:sid,title:d.title,day:old?.day||day,status:'draft',audience:'staff',body});
            const plan=rows('class_plan').find(p=>p.student_id===sid&&p.day===saved.day&&p.body.period===lessonPeriod);
            await save({...plan,id:plan?.id||requestId('plan:'+sid+':'+saved.day+':'+lessonPeriod),kind:'class_plan',student_id:sid,title:d.title,day:saved.day,status:'shared',body:{period:lessonPeriod,material:body.material,unit:body.unit,content:body.content,assignment:body.assignment}});
            if(d.material.trim()&&d.course.trim()){
              const progress=rows('progress').find(p=>p.student_id===sid&&p.title===d.material&&p.body.course===d.course);
              await save({...progress,id:progress?.id||requestId('progress:'+sid),kind:'progress',student_id:sid,title:d.material,day:saved.day,status:'active',body:{...progress?.body,course:d.course,track:d.track,unit:d.unit,stage:progress?.body.stage||'학습 중'}});
            }
            if(intent==='publish'){const {error}=await db.rpc('academy_publish',{p_id:saved.id,p_expected:saved.updated_at});if(error)throw error;}
            pendingStatusEdits.delete(statusKey(sid,lessonPeriod,lessonDay));results.push(`${name(sid)}: ${intent==='draft'?'저장':'게시'} 완료`);
          }catch(err){results.push(`${name(sid)}: 실패 — ${err.message}`);}
        }alert(results.join('\n'));if(results.some(t=>t.includes('실패'))){await load();throw new Error('실패한 학생을 확인해주세요. 저장된 초안은 유지되며, 다시 게시하면 완료된 학생은 건너뜁니다.');}
      }
      if(kind==='family'){
        const ids=[...f.elements.children.selectedOptions].map(o=>o.value);if(!ids.length&&!d.parentId)throw new Error('자녀를 선택해주세요.');
        const {data,error}=await db.functions.invoke('academy-family',{body:{parentId:d.parentId||undefined,name:d.name,loginId:d.loginId,password:authPassword(d.password),studentIds:ids}});if(error||data?.error)throw new Error(data?.error||error.message);
      }
      if(kind==='task')delete taskDrafts[f.dataset.shared];
      panel='';pendingTargets=null;pendingSelection.clear();batchIds.clear();await load();refresh();
    }catch(err){status.textContent=err.message||String(err);f.querySelectorAll('button').forEach(b=>b.disabled=false);}finally{busy=false;}
  }
  function clearTaskDrag(){
    draggingTask=null;
    document.querySelectorAll('.ac-task-dragging,.ac-task-drop-target').forEach(el=>el.classList.remove('ac-task-dragging','ac-task-drop-target'));
  }
  document.addEventListener('dragstart',e=>{
    const card=e.target.closest('[data-task-id]');if(!card)return;
    if(busy||!staff()||e.target.closest('button,input,select,textarea,a')){e.preventDefault();return;}
    draggingTask={id:card.dataset.taskId,board:card.closest('[data-task-board]')};
    e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',card.dataset.taskId);
    card.classList.add('ac-task-dragging');
  });
  document.addEventListener('dragover',e=>{
    const column=e.target.closest('[data-task-status]');
    if(!draggingTask||busy||!column||column.closest('[data-task-board]')!==draggingTask.board)return;
    e.preventDefault();e.dataTransfer.dropEffect='move';
    document.querySelectorAll('.ac-task-drop-target').forEach(el=>{if(el!==column)el.classList.remove('ac-task-drop-target');});
    column.classList.add('ac-task-drop-target');
  });
  document.addEventListener('dragleave',e=>{
    const column=e.target.closest('[data-task-status]');
    if(column&&!column.contains(e.relatedTarget))column.classList.remove('ac-task-drop-target');
  });
  document.addEventListener('drop',async e=>{
    const column=e.target.closest('[data-task-status]');
    if(!draggingTask||busy||!column||column.closest('[data-task-board]')!==draggingTask.board)return;
    e.preventDefault();const id=draggingTask.id,target=column.dataset.taskStatus;
    clearTaskDrag();busy=true;
    try{await moveTask(id,target);refresh();}catch(err){alert('업무 이동 실패: '+(err.message||String(err)));refresh();}finally{busy=false;}
  });
  document.addEventListener('dragend',clearTaskDrag);
  document.addEventListener('click',click,true);
  document.addEventListener('submit',submit,true);
  for(const event of ['input','change'])document.addEventListener(event,e=>{
    const master=e.target.closest('[data-ac-bulk-master]');
    if(e.target.matches('[data-ac-student-status]')&&event==='change')e.target.dataset.individuallyChanged='true';
    if(master&&event==='change')master.closest('form')?.querySelectorAll(`[data-ac-student-status="${master.dataset.acBulkMaster}"]`).forEach(field=>{if(field.dataset.individuallyChanged!=='true')field.value=master.value;});
    const makeup=e.target.closest('[data-ac-form="makeup"]');if(makeup)updateMakeupPicker(makeup);
    const f=e.target.closest('.ac-quick-task');if(f)taskDrafts[f.dataset.shared]=Object.fromEntries(new FormData(f));
  });
  document.addEventListener('keydown',e=>{
    if(e.target.matches('.ac-quick-task textarea')&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.target.form.requestSubmit();}
  });
  document.addEventListener('change',e=>{
    if(e.target.matches('[data-pending-teacher]')){pendingStatusMessage='';pendingTeacher=e.target.value;pendingSelection.clear();refresh();return;}
    if(e.target.matches('[data-pending-period]')){pendingStatusMessage='';pendingPeriod=e.target.value;pendingSelection.clear();refresh();return;}
    if(e.target.matches('[data-pending-select]')){const id=e.target.dataset.pendingSelect;if(!pendingRows().some(row=>row.studentId===id))return;e.target.checked?pendingSelection.add(id):pendingSelection.delete(id);refresh();return;}
    if(e.target.matches('[data-reflection-select]')){e.target.checked?reflectionSelection.add(e.target.dataset.reflectionSelect):reflectionSelection.delete(e.target.dataset.reflectionSelect);refresh();}
    if(e.target.matches('[data-comment-filter]')){commentFilter=e.target.value;refresh();}
    if(e.target.matches('[data-comment-search]')){commentSearch=e.target.value;refresh();}
    if(e.target.matches('[data-ac-select]')){e.target.checked?selected.add(e.target.dataset.acSelect):selected.delete(e.target.dataset.acSelect);refresh();}
    if(e.target.matches('[data-ac-class-teacher]')&&admin()){classTeacher=e.target.value;period='';selected.clear();batchIds.clear();refresh();}
    if(e.target.matches('[data-ac-custom-due]')){const el=e.target.closest('label').querySelector('input[type="datetime-local"]');el.disabled=!e.target.checked;el.hidden=!e.target.checked;el.required=e.target.checked;}
    if(e.target.matches('[data-ac-date]')){pendingStatusMessage='';day=e.target.value;selected.clear();pendingSelection.clear();pendingTargets=null;load().then(refresh);}
    if(e.target.matches('[data-ac-student]')){student=e.target.value;refresh();}
    if(e.target.matches('[data-ac-rank]')){rankMonths=Number(e.target.value);rankStart='';rankEnd='';rank().then(refresh).catch(err=>alert(err.message));}
    if(e.target.matches('[data-ac-rank-start]'))rankStart=e.target.value;
    if(e.target.matches('[data-ac-rank-end]'))rankEnd=e.target.value;
  },true);
  document.addEventListener('input',e=>{
    const comment=e.target.closest('.ac-parent-journal form');if(comment&&e.target.name==='text')parentCommentDrafts.set(comment.dataset.id,e.target.value);
    const f=e.target.closest('[data-ac-form="reflection"]');if(!f)return;clearTimeout(draftTimer);const key=draftKey('reflection');draftTimer=setTimeout(()=>{try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(new FormData(f))));f.querySelector('.ac-form-status').textContent='이 기기에 임시저장됨 · 제출 버튼을 눌러 선생님께 보내주세요.';}catch{f.querySelector('.ac-form-status').textContent='임시저장하지 못했습니다. 임시저장 버튼을 눌러주세요.';}},500);
  });
  // Refresh without interrupting forms or selecting students.
  const canAutoRefresh=()=>uid()&&document.visibilityState==='visible'&&!c().modalOpen&&!panel&&!document.querySelector('.ac-student-info[open]')&&!busy&&!draggingTask&&!selected.size&&!pendingSelection.size&&!reflectionSelection.size&&!document.activeElement?.closest('form')&&!document.querySelector('[data-ac-form="school-scores"]');
  setInterval(()=>{if(canAutoRefresh())load().then(()=>{if(canAutoRefresh())refresh();});},30000);
  return {render,load,doubleCheckCount:()=>staff()?doubleCheckSources().filter(i=>!sourceDone(i)).length:0,currentChildName:()=>allStudents().find(s=>s.id===current())?.name||'',reset(){pendingStatusEdits.clear();pendingStatusMessage='';photoClass.reset();pendingTeacher='';pendingPeriod='';pendingSelection.clear();pendingTargets=null;classTeacher='';requiredReviews=[];requiredReviewsReady=false;parentCommentDrafts.clear();reflectionDay=date();reflectionSessions=[];clearTimeout(draftTimer);journalDay=date();journalMonth=journalDay.slice(0,7);clearTaskDrag();commentReviews=[];commentNotifications=[];commentsReady=false;addedGrades.clear();items=[];children=[];points=[];loadedFor='';panel='';selected.clear();reflectionSelection.clear();reflectionBatch=[];lessonSessions=[];sessionDay='';student='';period='';}};
}
