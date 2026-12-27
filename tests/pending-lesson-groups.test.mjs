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

const pupils=[
  {id:'1',name:'나학생',schoolYear:'초1',schoolName:'예시초'},
  {id:'2',name:'가학생',schoolYear:'고1',schoolName:'예시고'},
  {id:'3',name:'다학생'}
];
const slots=[
  {studentId:'1',teacherIds:['t1'],period:'1400-1450'},
  {studentId:'2',teacherIds:['t2'],period:'1800-1900'},
  {studentId:'2',teacherIds:['t1'],period:'1600-1700'},
  {studentId:'3',teacherIds:[],period:'1300-1400'}
];
const ordered=filters=>compactPendingStudents(slots,pupils,teachers,filters);
assert.deepEqual(ordered().map(r=>r.studentId),['2','1','3']);
assert.deepEqual(ordered()[0].periods,['1600-1700','1800-1900']);
assert.deepEqual(ordered({query:' 예시  고1 박선생 가학 '}).map(r=>r.studentId),['2']);
assert.deepEqual(ordered({query:'박선생'})[0].periods,['1800-1900']);
assert.deepEqual(ordered({teacher:'t1',query:'박선생'}),[]);
assert.deepEqual(ordered({period:'1400-1450',query:'예시초 김'}).map(r=>r.studentId),['1']);
assert.deepEqual(ordered({query:'다학'})[0].studentId,'3');
console.log('PASS: Korean name order and combined journal search');
