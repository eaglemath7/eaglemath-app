export function recentStudy(items,records,id,today){
  const own=items.filter(x=>x.student_id===id && x.day<=today);
  const lessons=own.filter(x=>x.kind==='lesson'&&x.status==='published').map(x=>({...x.body,day:x.day}));
  for(const r of records){
    if(r.hidden||r.isDraft||!r.studentIds.includes(id)||r.lessonDate>today) continue;
    if(!lessons.some(x=>x.day===r.lessonDate&&x.period===r.period)) lessons.push({...r,day:r.lessonDate});
  }
  lessons.sort((a,b)=>b.day.localeCompare(a.day)||String(b.period).localeCompare(String(a.period)));
  return {latest:lessons.filter(x=>x.day===lessons[0]?.day),own:own.sort((a,b)=>b.day.localeCompare(a.day))};
}

export function portfolioSummary({id,items,state,today,h,history,canRecord}){
  const {latest,own}=recentStudy(items,state.records,id,today);
  const field=(label,value)=>value!=null&&value!==''?'<div><b>'+label+'</b> '+h(String(value))+'</div>':'';
  const group=(label,content)=>'<details class="panel"><summary>'+label+'</summary>'+(content||'등록된 내용이 없습니다.')+'</details>';
  const list=(kind,body)=>own.filter(x=>x.kind===kind).map(x=>'<article>'+h(x.day)+' · '+h(x.title||'')+body(x.body)+'</article>').join('');
  const date=latest[0]?.day;
  const study=latest.map(x=>'<article>'+field('수업 시간',x.period)+field('교재',x.material)+field('진도',[x.unit,x.pages].filter(Boolean).join(' · '))+field('수업 내용',x.content)+field(date===today?'오늘의 과제':'최근 과제',x.assignment||'기록 없음')+field('다음 계획',x.nextPlan||x.next_plan)+'</article>').join('');
  const progress=list('progress',b=>field('과정',b.course)+field('진도',b.unit)+field('단계',b.stage)+field('이해도',b.understanding));
  const exams=list('assessment',b=>field('평가',[b.school_grade,b.term,b.category].filter(Boolean).join(' · '))+field('점수',[b.score,b.total].filter(v=>v!=null).join(' / '))+field('메모',b.note));
  const comments=state.comments.filter(x=>x.studentId===id&&!x.hidden).map(x=>'<article>'+h((x.createdAt||'').slice(0,10))+' '+h(x.content||'')+'</article>').join('');
  return '<div class="portfolio"><section class="panel"><h3>최근 수업 '+h(date||'')+'</h3>'+
    (study||'게시된 수업 기록이 없습니다.')+(date!==today?field('오늘의 과제','오늘 게시된 수업 기록이 없습니다.'):'')+
    (progress?'<h4>교재별 현재 진도</h4>'+progress:'')+'</section>'+
    (canRecord?'<div class="toolbar"><button type="button" data-ac="books" data-id="'+h(id)+'">교재별 진도 체크</button><button type="button" class="primary" data-ac="consultations"  data-id="'+h(id)+'">상담 기록 · 작성</button><button type="button" data-ac="term-reports" data-id="'+h(id)+'">학기별 분석지</button></div>':'')+
    group('날짜별 수업 · 출결 · 과제 · 알림장',history)+group('시험 · 평가 기록',exams)+
    group('질문 · 답변 · 댓글',list('question',b=>field('질문',b.text))+list('reply',b=>field('답변',b.text))+comments)+'</div>';
}

export function birthdayLists(students,today){
  const key=today.slice(5).replace('-','');
  const result={today:[],month:[],missing:[]};
  for(const s of students){
    if(!s.active||s.status!=='재원')continue;
    const b=String(s.birthday4||'');
    const iso='2000-'+b.slice(0,2)+'-'+b.slice(2);
    if(!/^\d{4}$/.test(b)||!Number.isFinite(Date.parse(iso))||new Date(iso).toISOString().slice(0,10)!==iso){
      result.missing.push(s);continue;
    }
    if(b===key)result.today.push(s);
    if(b.slice(0,2)===key.slice(0,2))result.month.push(s);
  }
  result.month.sort((a,b)=>a.birthday4.localeCompare(b.birthday4));
  return result;
}
export function consultationQueue(students,entries,today){
  const latest=new Map();
  for(const c of entries){
    const prev=latest.get(c.student_id);
    if(c.day<=today&&(!prev||c.day>prev.day||(c.day===prev.day&&c.created_at>prev.created_at)))latest.set(c.student_id,c);
  }
  const due=[],missing=[];
  for(const s of students){
    if(!s.active||s.status!=='재원')continue;
    const c=latest.get(s.id);
    if(!c){missing.push(s);continue;}
    const deadline=c.follow_date||new Date(Date.parse(c.day)+90*86400000).toISOString().slice(0,10);
    if(deadline<=today)due.push({s,deadline,day:c.day});
  }
  return {due:due.sort((a,b)=>a.deadline.localeCompare(b.deadline)),missing};
}
export function reminders(students,entries,today,canRecord,admin,h){
  const birthdays=birthdayLists(students,today);
  const profile=s=>'<button type="button" class="link-button" data-action="viewStudent" data-id="'+h(s.id)+'">'+h(s.name)+' '+h(s.schoolYear)+'</button>';
  const row=s=>'<span>'+s.birthday4.slice(2)+'일 '+profile(s)+'</span>';
  const call=s=>profile(s)+' <button type="button" data-ac="consultations" data-id="'+h(s.id)+'">상담 기록</button>';
  const eligible=students.filter(s=>canRecord(s.id));
  const {due,missing}=consultationQueue(eligible,entries||[],today);
  return '<section class="panel portfolio"><h3>오늘 생일 · '+birthdays.today.length+'명</h3><div class="toolbar">'+
    (birthdays.today.map(profile).join('')||'오늘 생일인 학생이 없습니다.')+'</div>'+
    '<details open><summary>'+Number(today.slice(5,7))+'월 생일 · '+birthdays.month.length+'명</summary><div class="toolbar">'+
    (birthdays.month.map(row).join('')||'이달에 등록된 생일이 없습니다.')+'</div></details>'+
    (admin?'<details><summary>생일 미등록 · 확인 필요 '+birthdays.missing.length+'명</summary><div class="toolbar">'+birthdays.missing.map(profile).join('')+'</div></details>':'')+
    (!eligible.length?'':entries===null?'<p>상담 기록 연결을 확인해 주세요.</p>':
      '<details '+(due.length?'open':'')+'><summary>상담할 학생 · '+due.length+'명</summary>'+due.map(({s,deadline,day})=>'<article>'+call(s)+' 마지막 상담 '+day+' · 상담일 '+deadline+'</article>').join('')+'</details>'+
      '<details><summary>상담 이력 없음 · '+missing.length+'명</summary>'+missing.map(s=>'<article>'+call(s)+'</article>').join('')+'</details>')+'</section>';
}

export function spans(pages){
  const out=[];
  for(const n of [...new Set(pages)].sort((a,b)=>a-b)){
    const last=out.at(-1);
    if(last&&last[1]+1===n)last[1]=n;
    else out.push([n,n]);
  }
  return out.map(([a,b])=>a===b?a:a+'–'+b).join(', ');
}
export function bookCard(t,h){
  const max=t.last_page,at=t.current_page,done=t.completed||[];
  const bars=spans(done).split(', ').filter(Boolean).map(s=>{
    const [a,b=a]=s.split('–').map(Number);
    return '<i style="left:'+((a-1)*100/max)+'%;width:'+((b-a+1)*100/max)+'%"></i>';
  }).join('');
  return '<article><b>'+h(t.book)+'</b> '+h(t.edition||'')+
    '<div>현재 '+(at?at+'쪽':'미입력')+' · 완료 '+done.length+(max?' / '+max:'')+'쪽</div>'+
    (max?'<div class="book-track">'+bars+(at?'<em style="left:'+((at-.5)*100/max)+'%"></em>':'')+'</div>':'')+
    '<small>완료한 쪽 '+(spans(done)||'없음')+'</small></article>';
}
export function openPortfolio({db,id,name,grade,h,today,admin,staff,mode,onSaved,teacher,books=[]}){
  const dialog=document.createElement('dialog');
  dialog.className='student-file';
  const topic={consultations:'상담 기록',books:'교재별 진도','term-reports':'학기별 성적 · 시험 분석지'}[mode];
  dialog.innerHTML='<header><strong>'+h(name)+' · '+topic+'</strong><button type="button">닫기</button></header><p role="alert"></p><div class="portfolio">불러오는 중…</div>';
  document.body.append(dialog);
  const body=dialog.querySelector('.portfolio'),error=dialog.querySelector('[role=alert]');
  const urls=[];
  let busy=false;
  dialog.querySelector('button').onclick=()=>{if(!busy)dialog.close()};
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  dialog.onclose=()=>{urls.forEach(u=>URL.revokeObjectURL(u));dialog.remove()};
  dialog.showModal();
  const run=async fn=>{
    if(busy)return;
    busy=true;error.textContent='';body.inert=true;
    try{await fn()}catch(e){error.textContent=e instanceof RangeError?e.message:'처리하지 못했습니다. 서버 연결과 권한, 중복 기록을 확인해 주세요.';dialog.scrollTop=0}
    finally{busy=false;body.inert=false}
  };
  const query=async q=>{
    const r=await q;
    if(r.error)throw r.error;
    if(!dialog.open)throw Error();
    return r.data;
  };
  const table=()=>db.from('student_term_reports');
  const button=(cmd,label)=>'<button type="button" data-cmd="'+h(cmd)+'">'+h(label)+'</button>';
  const field=(label,k,v='',type='text',attrs='')=>'<label>'+label+'<input type="'+type+'" name="'+k+'" value="'+h(v??'')+'" '+attrs+'></label>';
  const area=(label,k,v='')=>'<label>'+label+'<textarea name="'+k+'">'+h(v)+'</textarea></label>';
  let actions={},submit;
  function show(html,handlers={},save=null){
    body.innerHTML=html;actions=handlers;submit=save;dialog.scrollTop=0;
  }
  body.onclick=e=>{
    const b=e.target.closest('[data-cmd]');
    if(b&&actions[b.dataset.cmd])run(actions[b.dataset.cmd]);
  };
  body.onsubmit=e=>{
    e.preventDefault();
    const f=e.target;
    if(submit)run(()=>submit(Object.fromEntries(new FormData(f)),f));
  };
  async function consultations(){
    const data=await query(db.from('student_consultations').select('*').eq('student_id',id).order('day',{ascending:false}).order('created_at',{ascending:false}));
    show('<form>'+field('상담일','day',today,'date','required max="'+today+'"')+
      field('상담 대상','party','','text','required maxlength="80" placeholder="학부모, 학생 등"')+area('상담 내용','note')+
      area('다음에 확인할 일','follow_up')+field('다음 상담일 · 비워두면 90일 후','follow_date','','date')+
      '<button class="primary">상담 저장</button></form><h3>이전 상담 '+data.length+'건</h3>'+
      data.map(r=>'<article><b>'+h(r.day)+' · '+h(r.party)+'</b> '+h(teacher(r.writer))+'<p>'+h(r.note)+'</p>'+
        (r.follow_up?'<p>후속 확인 · '+h(r.follow_up)+'</p>':'')+(r.follow_date?'다음 상담 '+h(r.follow_date):'')+'</article>').join(''),{},async d=>{
      if(!d.note.trim()||!d.party.trim()||(d.follow_date&&d.follow_date<d.day))throw new RangeError('상담 내용과 날짜를 확인해 주세요.');
      await query(db.from('student_consultations').insert({...d,student_id:id,follow_date:d.follow_date||null}));
      show('상담이 저장되었습니다.');await onSaved();await consultations();
    });
  }
  async function tracks(){
    const data=await query(db.from('student_book_tracks').select('*').eq('student_id',id));
    const keys=[...new Set([...books,...data.map(t=>t.book)])];
    show('<p>파란색은 완료한 쪽, 빨간 선은 지금 공부하는 쪽입니다.</p>'+
      keys.map((key,i)=>bookCard(data.find(t=>t.book===key)||{book:key},h)+button('b'+i,'진도 체크')).join('')+
      button('add','교재 추가'),{add:()=>editTrack(),...Object.fromEntries(keys.map((k,i)=>['b'+i,()=>editTrack(data.find(t=>t.book===k)||{book:k})]))});
  }
  function editTrack(t={}){
    const done=new Set(t.completed||[]);
    show(bookCard(t.book?t:{book:'새 교재'},h)+'<form>'+
      field('교재 · 학년 · 학기','book',t.book,'text',t.book?'readonly':'required list="book-options"')+
      '<datalist id="book-options">'+Object.keys({...highCourses,중1:1,중2:1,중3:1}).flatMap(bookOptions).map(b=>'<option value="'+h(b)+'"></option>').join('')+'</datalist>'+
      field('판본 · 발행 연도','edition',t.edition,'text',t.version?'readonly':'')+
      field('본문 마지막 쪽','last_page',t.last_page,'number','min="1" max="5000"')+
      field('현재 수업 중인 쪽','current_page',t.current_page,'number','min="1" max="5000"')+
      '<fieldset><legend>완료한 범위만 체크</legend>'+field('시작 쪽','start','','number','min="1" max="5000"')+field('끝 쪽 · 한 쪽이면 생략','end','','number','min="1" max="5000"')+
      '<select name="operation"><option value="add">✓ 완료 표시</option><option value="remove">완료 취소</option></select></fieldset>'+
      '<button class="primary">진도 저장</button></form>'+button('back','목록'),{back:tracks},async d=>{
      const last=Number(d.last_page)||null,cur=Number(d.current_page)||null;
      if((d.end&&!d.start)||(d.end&&+d.end<+d.start)||!d.book.trim())throw new RangeError('교재명과 범위를 확인해 주세요.');
      if(d.start)for(let n=+d.start;n<=+(d.end||d.start);n++)d.operation==='add'?done.add(n):done.delete(n);
      if(last&&Math.max(cur,...done)>last)throw new RangeError('본문 마지막 쪽을 넘어갑니다.');
      const row={last_page:last,current_page:cur,completed:[...done],edition:d.edition};
      const tab=db.from('student_book_tracks');
      await query((t.version?tab.update({...row,version:t.version+1}).eq('student_id',id).eq('book',t.book).eq('version',t.version):tab.insert({...row,student_id:id,book:d.book.trim()})).select().single());
      await tracks();await onSaved();
    });
  }
  async function reports(){
    const data=await query(table().select('*').eq('student_id',id).order('year',{ascending:false}));
    const handlers={new:()=>editReport(),school:()=>schoolNote()};
    const grid=[...new Set(data.map(r=>r.year))].map(y=>{
      const byYear=data.filter(r=>r.year===y);
      const cells=[1,2].flatMap(term=>['중간고사','기말고사'].map(exam=>{
        const r=byYear.find(x=>x.term===term&&x.exam===exam);
        if(!r)return '<td>—</td>';
        handlers[r.id]=()=>view(r);
        return '<td>'+button(r.id,r.score==null?'열기':r.score+'점')+'<br><small>'+(r.published?'공개':'비공개')+'</small></td>';
      }));
      return '<tr><th>'+y+'<br>'+h(byYear[0].grade)+'</th>'+cells.join('')+'</tr>';
    }).join('');
    show((staff?'<div class="toolbar">'+button('new','성적 · 분석지 등록')+(admin?button('school','학교 공통 분석 등록'):'')+'</div>':'')+
      (grid?'<table><thead><tr><th>학년도</th><th>1학기<br>중간</th><th>1학기<br>기말</th><th>2학기<br>중간</th><th>2학기<br>기말</th></tr></thead><tbody>'+grid+'</tbody></table><p>점수를 누르면 시험별 자료가 열립니다.</p>':'아직 열람할 시험 기록이 없습니다.'),handlers);
  }
  const mdInput=area('분석 내용','markdown')+field('또는 MD 파일 불러오기','md','','file','accept=".md,.txt"');
  body.onchange=async e=>{
    const el=e.target;
    if(el.name==='md'&&el.files[0]){
      if(el.files[0].size>400000){error.textContent='파일이 너무 큽니다.';return;}
      el.form.elements.markdown.value=await el.files[0].text();
    }
  };
  const back=button('back','성적 목록');
  function schoolNote(){
    show('<form>'+field('학교 · 학년 · 학년도 · 시험명','label','','text','required')+
      '<p>여러 학생에게 공통으로 연결됩니다. 학생 개인 정보는 제외해 주세요.</p>'+mdInput+
      '<button class="primary">공통 분석 저장</button></form>'+back,{back:reports},async d=>{
      await query(db.from('school_exam_notes').insert({label:d.label,markdown:d.markdown}));await reports();
    });
  }
  async function editReport(r={}){
    const schools=await query(db.from('school_exam_notes').select('id,label').order('label'));
    show('<form>'+(r.id?'<b>'+h(r.title)+'</b>':
      field('학년도','year',today.slice(0,4),'number','required min="2000" max="2200"')+
      field('시험 당시 학년','grade',grade,'text','required maxlength="20"')+
      '<select name="term" aria-label="학기"><option value="1">1학기</option><option value="2">2학기</option></select><select name="exam" aria-label="시험"><option>중간고사</option><option>기말고사</option></select>')+
      field('점수 · 100점 만점','score',r.score,'number','min="0" max="100" step="any"')+
      '<label>학교 공통 분석<select name="school_note"><option value="">없음</option>'+schools.map(s=>'<option value="'+s.id+'" '+(s.id===r.school_note?'selected':'')+'>'+h(s.label)+'</option>').join('')+'</select></label>'+
      area('개별 분석 · 제목은 #, 사진 위치는 [사진1]처럼 작성','markdown',r.markdown)+field('MD 파일 불러오기','md','','file','accept=".md,.txt"')+
      '<button class="primary">비공개 저장</button></form>'+back,{back:reports},async d=>{
      const values={score:d.score===''?null:Number(d.score),markdown:d.markdown,school_note:d.school_note||null};
      const q=r.id?table().update({...values,version:r.version+1}).eq('id',r.id).eq('version',r.version).eq('published',false):
        table().insert({...values,student_id:id,year:+d.year,grade:d.grade,term:+d.term,exam:d.exam,title:d.year+'학년도 '+d.grade+' '+d.term+'학기 '+d.exam});
      await view(await query(q.select().single()));
    });
  }
  async function view(r){
    const school=r.school_note?await query(db.from('school_exam_notes').select('markdown').eq('id',r.school_note).single()):null;
    const bucket=db.storage.from('term-images');
    const files=await query(bucket.list(r.id,{sortBy:{column:'name',order:'asc'},limit:100}));
    const photos=[];
    for(const file of files){
      const url=URL.createObjectURL(await query(bucket.download(r.id+'/'+file.name)));
      urls.push(url);photos.push(url);
    }
    const blocks=[{heading:true,text:name+' · '+r.title+(r.score==null?'':' · '+r.score+'점')}];
    const seen=new Set();
    const photo=i=>{if(photos[i]&&!seen.has(i)){seen.add(i);blocks.push({url:photos[i],text:'사진 '+(i+1)})}};
    function lines(text,personal){
      for(const line of text.split(/\r?\n/)){
        const m=personal&&line.trim().match(/^\[사진(\d+)\]$/);
        if(m&&photos[+m[1]-1])photo(+m[1]-1);
        else if(line.trim())blocks.push({heading:/^#+ /.test(line),text:line.replace(/^#+ /,'').replace(/^[-*] /,'• ').replaceAll('**','')});
      }
    }
    if(school)lines(school.markdown,false);
    lines(r.markdown,true);photos.forEach((_,i)=>photo(i));
    const html=blocks.map(b=>b.url?'<figure><img src="'+b.url+'" alt="'+b.text+'"><figcaption>'+b.text+'</figcaption></figure>':b.heading?'<h3>'+h(b.text)+'</h3>':'<p>'+h(b.text)+'</p>').join('');
    show(back+'<article>'+html+'</article><div class="toolbar">'+button('pdf','PDF 저장')+button('images','이미지 저장')+
      (staff&&!r.published?button('edit','수정'):'')+(admin?button('toggle',r.published?'공개 중지':'학생 · 학부모에게 공개'):'')+'</div>'+
      (staff&&!r.published?'<form><label>시험지 사진 추가<input type="file" name="photos" multiple required accept="image/jpeg,image/png,image/webp"></label><button>사진 추가</button></form>':''),
      {back:reports,edit:()=>editReport(r),toggle:async()=>{
        if(!confirm(name+' · '+r.title+(r.published?' 공개를 중지할까요?':' 자료와 사진을 학생과 연결된 학부모에게 공개할까요?')))return;
        await query(table().update({published:!r.published,version:r.version+1}).eq('id',r.id).eq('version',r.version).select().single());
        await reports();
      },pdf:()=>downloadPages(blocks,true,body),images:()=>downloadPages(blocks,false,body)},async(_,f)=>{
        const imgs=[...f.elements.photos.files];
        if(imgs.length+files.length>100||imgs.some(x=>x.size>10485760||!['image/jpeg','image/png','image/webp'].includes(x.type)))throw new RangeError('사진은 장당 10MB 이하, 시험별 100장까지 가능합니다.');
        const now=Date.now();
        for(const [i,img] of imgs.entries())await query(bucket.upload(r.id+'/'+now+'-'+String(i).padStart(3,'0')+'-'+crypto.randomUUID()+'.'+img.type.split('/')[1],img));
        await view(r);
      });
  }
  run(mode==='consultations'?consultations:mode==='books'?tracks:reports);
  return dialog;
}

// Fixed-size JPEG pages are encoded locally, without sending the report to a converter.
export function imagePdf(images){
  const parts=[],offsets=[0];let size=0;
  function add(v){const b=typeof v==='string'?new TextEncoder().encode(v):v;parts.push(b);size+=b.length}
  function obj(n,v){offsets[n]=size;add(n+' 0 obj\n'+v+'\n')}
  add('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  obj(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>\nendobj');
  images.forEach((bytes,i)=>{
    const n=3+i*3;
    obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(n+2)+' 0 R >> >> /Contents '+(n+1)+' 0 R >>\nendobj');
    const stream='q 595 0 0 842 0 0 cm /Im Do Q\n';
    obj(n+1,'<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream\nendobj');
    obj(n+2,'<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream');
    add(bytes);add('\nendstream\nendobj\n');
  });
  const start=size;
  add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const pos of offsets.slice(1))add(String(pos).padStart(10,'0')+' 00000 n \n');
  add('trailer\n<< /Root 1 0 R /Size '+offsets.length+' >>\nstartxref\n'+start+'\n%%EOF');
  return new Blob(parts,{type:'application/pdf'});
}
async function downloadPages(blocks,pdf,body){
  await document.fonts.ready;
  const pages=[],canvas=document.createElement('canvas');
  canvas.width=1190;canvas.height=1684;
  const ctx=canvas.getContext('2d');let y;
  function begin(){
    ctx.fillStyle='white';ctx.fillRect(0,0,1190,1684);
    ctx.fillStyle='#174690';ctx.font='bold 27px sans-serif';
    ctx.fillText('독수리수학학원     |     수학 시험 분석',65,78);
    ctx.fillText(String(pages.length+1),1080,1620);
    ctx.fillRect(65,100,1060,4);y=165;
  }
  async function end(){
    const page=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
    if(!page)throw Error();
    pages.push(page);begin();
  }
  begin();
  for(const b of blocks){
    if(b.url){
      const img=new Image();img.src=b.url;await img.decode();
      const scale=Math.min(1060/img.width,1330/img.height);
      const w=img.width*scale,ht=img.height*scale;
      if(y+ht>1560)await end();
      ctx.drawImage(img,(1190-w)/2,y,w,ht);y+=ht+55;continue;
    }
    if(y> (b.heading?1460:1560))await end();
    const font=(b.heading?'bold 39':'32')+'px sans-serif';
    const put=async s=>{
      if(y>1560)await end();
      ctx.font=font;ctx.fillStyle=b.heading?'#174690':'#1a304d';ctx.fillText(s,65,y);y+=52;
    };
    ctx.font=font;let line='';
    for(const ch of b.text){
      if(ctx.measureText(line+ch).width>1050){await put(line);line='';}
      line+=ch;
    }
    await put(line);y+=24;
  }
  await end();
  const files=pdf?[new File([imagePdf(await Promise.all(pages.map(async p=>new Uint8Array(await p.arrayBuffer()))))],'시험분석.pdf',{type:'application/pdf'})]:
    pages.map((p,i)=>new File([p],'시험분석-'+(i+1)+'.jpg',{type:'image/jpeg'}));
  body.querySelector('.exports')?.remove();
  const links=document.createElement('div');links.className='exports toolbar';
  files.forEach(f=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.textContent=f.name;
    body.closest('dialog').addEventListener('close',()=>URL.revokeObjectURL(a.href),{once:true});links.append(a);
  });
  if(navigator.canShare?.({files})){
    const b=document.createElement('button');b.textContent='휴대폰에 저장 · 공유';
    b.onclick=()=>navigator.share({files}).catch(()=>{});links.prepend(b);
  }
  body.append(links);links.scrollIntoView({block:'nearest'});
  if(files.length===1&&!navigator.canShare?.({files}))links.firstChild.click();
}

export const highCourses={'고1':['공통수학(상)','공통수학(하)'],'고2':['대수','미적분Ⅰ'],'고3':['확률과 통계','미적분Ⅱ']};
export function bookOptions(grade){
  const courses=highCourses[grade]||(/^중[1-3]$/.test(grade)?['1학기','2학기']:[]);
  return courses.flatMap(course=>['개념원리','숨마쿰라우데 스타트업'].map(book=>book+' · '+grade+' '+course));
}
