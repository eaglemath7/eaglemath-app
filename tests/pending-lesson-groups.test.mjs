import assert from 'node:assert/strict';
import { lessonStatusForStudent, pendingLessonGroups, compactPendingStudents } from '../academy.js';

const teachers=[{id:'t1',name:'김선생'},{id:'t2',name:'박선생'}];
const groups=pendingLessonGroups([
  {studentId:'s3',period:'1500-1550',teacherIds:['t1']},
  {studentId:'s1',period:'1400-1450',teacherIds:['t2']},
  {studentId:'s2',period:'1400-1450',teacherIds:['t1']},
  {studentId:'s4',period:'1400-1450',teacherIds:[]}
],teachers);

assert.deepEqual(groups.map(group=>group.period),['1400-1450','1500-1550']);
assert.deepEqual(groups[0].teacherGroups.map(group=>group.teacherNames.join(' · ')),['김선생','미배정','박선생']);
assert.equal(groups[0].teacherGroups.reduce((sum,group)=>sum+group.sessions.length,0),3);
assert.equal(groups[1].teacherGroups[0].teacherNames[0],'김선생');
assert.deepEqual(lessonStatusForStudent({attendance:'present',homework_status:'완료',attitude:'좋음','attendance:s2':'late','homework_status:s2':'일부'},'s2'),{attendance:'late',homework_status:'일부',attitude:'좋음'});
assert.deepEqual(lessonStatusForStudent({},'s3',{attendance:'absent',homework_status:'미완료',attitude:'집중 도움 필요'}),{attendance:'absent',homework_status:'미완료',attitude:'집중 도움 필요'});
console.log('PASS: pending lessons are grouped by time and teacher');

// 같은 시작 시각이면 종료 시각과 무관하게 저학년부터, 같은 학년은 가나다순.
const grades=['초1','초2','초3','초4','초5','초6','중1','중2','중3','고1','고2','고3'];
const pupils=grades.map((schoolYear,id)=>({id:String(id),schoolYear,name:'나학생'}));
pupils.push({id:'first',schoolYear:'중1',name:'가학생'},{id:'unknown',name:'가학생'});
const slots=pupils.map(({id},i)=>({studentId:id,teacherIds:['t1'],period:i%2?'1400-1450':'14:00–16:00'})).reverse();
slots.push({studentId:'11',period:'보충 9:30–10:00',teacherIds:['t2']});
const ordered=filters=>compactPendingStudents(slots,pupils,teachers,filters);
const expected=['0','1','2','3','4','5','first','6','7','8','9','10','11','unknown'];
assert.deepEqual(ordered({teacher:'t1'}).map(r=>r.studentId),expected);
assert.deepEqual(ordered().map(r=>r.studentId),['11',...expected.filter(id=>id!=='11')]);
assert.deepEqual(ordered()[0].periods,['보충 9:30–10:00','1400-1450']);
assert.deepEqual(ordered()[0].sessions.map(s=>s.period),ordered()[0].periods);
assert.deepEqual(ordered({period:'14:00–16:00'}).map(r=>r.studentId),['0','2','4','first','6','8','10']);
console.log('PASS: start time, elementary through high school, then Korean name');
