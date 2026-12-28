import { authPassword } from './auth-password.js?v=1';
import { verifyRecordWriter } from './record-auth.js?v=1';
import { createAcademy } from "./academy.js?v=68";
import { enableMobileShell } from './mobile-shell.js?v=1';
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://yftnpfphrkmrrofbvphj.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmdG5wZnBocmttcnJvZmJ2cGhqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExMTIwNzUsImV4cCI6MjA5NjY4ODA3NX0.sPx91LSD9z_OkfH0ebm-6T9DJ4quEhvCdvE7RO_U8s8";
// anon key는 이제 공개되어도 안전합니다 — 실제 접근 제어는 Supabase Row Level Security가 담당합니다.
const portal = location.pathname.match(/\/(teacher|student|parent)(?:\/|$)/)?.[1] || "";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, portal ? { auth: { storageKey: `eagle-${portal}-session` } } : {});

const DAYS = ["월", "화", "수", "목", "금", "토", "일"];
const DEFAULT_PERIODS = ["1교시", "2교시", "3교시", "4교시", "5교시", "6교시"];
const ATTENDANCE = ["정시출석", "지각", "결석"];
const HOMEWORK = ["완벽", "잘함", "보통", "부족", "미완료"];
const FOCUS_LEVELS = ["매우 좋음", "좋음", "보통", "도움 필요"];
const LESSON_TYPES = ["정규", "보충", "특강", "개별지도"];
const DEFAULT_MATERIALS = ["디딤돌기본", "디딤돌응용", "쎈", "쎈B", "숨마쿰라우데 스타트업", "숨마쿰라우테", "개념원리", "백발백중", "일품수학", "블랙라벨", "학습지"];
const DEFAULT_UNITS = [
  "초1-1 9까지의 수", "초1-1 여러 가지 모양", "초1-1 덧셈과 뺄셈", "초1-1 비교하기", "초1-1 50까지의 수",
  "초1-2 100까지의 수", "초1-2 덧셈과 뺄셈", "초1-2 여러 가지 모양", "초1-2 시계 보기와 규칙 찾기", "초1-2 덧셈과 뺄셈 활용",
  "초2-1 세 자리 수", "초2-1 여러 가지 도형", "초2-1 덧셈과 뺄셈", "초2-1 길이 재기", "초2-1 분류하기", "초2-1 곱셈",
  "초2-2 네 자리 수", "초2-2 곱셈구구", "초2-2 길이 재기", "초2-2 시각과 시간", "초2-2 표와 그래프", "초2-2 규칙 찾기",
  "초3-1 덧셈과 뺄셈", "초3-1 평면도형", "초3-1 나눗셈", "초3-1 곱셈", "초3-1 길이와 시간", "초3-1 분수와 소수",
  "초3-2 곱셈", "초3-2 나눗셈", "초3-2 원", "초3-2 분수", "초3-2 들이와 무게", "초3-2 자료의 정리",
  "초4-1 큰 수", "초4-1 각도", "초4-1 곱셈과 나눗셈", "초4-1 평면도형의 이동", "초4-1 막대그래프", "초4-1 규칙 찾기",
  "초4-2 분수의 덧셈과 뺄셈", "초4-2 삼각형", "초4-2 소수의 덧셈과 뺄셈", "초4-2 사각형", "초4-2 꺾은선그래프", "초4-2 다각형",
  "초5-1 자연수의 혼합 계산", "초5-1 약수와 배수", "초5-1 규칙과 대응", "초5-1 약분과 통분", "초5-1 분수의 덧셈과 뺄셈", "초5-1 다각형의 둘레와 넓이",
  "초5-2 수의 범위와 어림하기", "초5-2 분수의 곱셈", "초5-2 합동과 대칭", "초5-2 소수의 곱셈", "초5-2 직육면체", "초5-2 평균과 가능성",
  "초6-1 분수의 나눗셈", "초6-1 각기둥과 각뿔", "초6-1 소수의 나눗셈", "초6-1 비와 비율", "초6-1 여러 가지 그래프", "초6-1 직육면체의 부피와 겉넓이",
  "초6-2 분수와 소수의 혼합 계산", "초6-2 원의 넓이", "초6-2 비례식과 비례배분", "초6-2 원기둥 원뿔 구", "초6-2 경우의 수",
  "중1 수와 연산", "중1 문자와 식", "중1 좌표평면과 그래프", "중1 기본 도형", "중1 평면도형", "중1 입체도형", "중1 자료의 정리와 해석",
  "중2 유리수와 순환소수", "중2 식의 계산", "중2 일차부등식과 연립일차방정식", "중2 일차함수", "중2 도형의 성질", "중2 도형의 닮음", "중2 확률",
  "중3 실수와 그 계산", "중3 다항식의 곱셈과 인수분해", "중3 이차방정식", "중3 이차함수", "중3 삼각비", "중3 원의 성질", "중3 통계",
  "고1 공통수학1 다항식", "고1 공통수학1 방정식과 부등식", "고1 공통수학1 경우의 수", "고1 공통수학1 행렬",
  "고1 공통수학2 도형의 방정식", "고1 공통수학2 집합과 명제", "고1 공통수학2 함수와 그래프",
  "고2 대수 지수함수와 로그함수", "고2 대수 삼각함수", "고2 대수 수열",
  "고2 미적분Ⅰ 함수의 극한과 연속", "고2 미적분Ⅰ 미분", "고2 미적분Ⅰ 적분",
  "고2 확률과 통계 경우의 수", "고2 확률과 통계 확률", "고2 확률과 통계 통계",
  "고2 기하 이차곡선", "고2 기하 공간도형과 공간좌표", "고2 기하 벡터",
  "고3 미적분Ⅱ 수열의 극한", "고3 미적분Ⅱ 미분법", "고3 미적분Ⅱ 적분법"
];
const GRADES = ["초1", "초2", "초3", "초4", "초5", "초6", "중1", "중2", "중3", "고1", "고2", "고3"];
const TERMS = ["1학기", "2학기"];
// 재원: 정상적으로 다니는 중. 휴원: 일시적으로 쉬는 중(로그인은 막히지만 곧 돌아올 예정).
// 퇴원: 완전히 그만둠. 셋 다 학생 행과 학습기록은 그대로 남아있고, 나중에 다시
// "재원"으로 바꾸면(재등록) 기존 기록이 그대로 이어집니다.
const STUDENT_STATUSES = ["재원", "휴원", "퇴원"];
// 삭제: 학생 표/탭 어디에도 안 보이는 휴지통 상태. 다른 세 상태와 마찬가지로
// 행과 기록은 안 지워지고, 휴지통에서 "복구"를 누르면 재원으로 바로 돌아옵니다.
// 진짜로 계정까지 완전히 지우고 싶을 때만 휴지통 안의 "완전 삭제"를 씁니다.
const DELETED_STATUS = "삭제";
const KOREAN_HOLIDAYS = {
  "2026-01-01": "신정",
  "2026-02-16": "설날 연휴", "2026-02-17": "설날", "2026-02-18": "설날 연휴",
  "2026-03-01": "삼일절", "2026-03-02": "대체공휴일",
  "2026-05-05": "어린이날", "2026-05-24": "부처님오신날", "2026-05-25": "대체공휴일",
  "2026-06-03": "전국동시지방선거", "2026-06-06": "현충일", "2026-07-17": "제헌절",
  "2026-08-15": "광복절", "2026-08-17": "대체공휴일",
  "2026-09-24": "추석 연휴", "2026-09-25": "추석", "2026-09-26": "추석 연휴",
  "2026-10-03": "개천절", "2026-10-05": "대체공휴일", "2026-10-09": "한글날",
  "2026-12-25": "성탄절"
};

const toList = (value) => Array.isArray(value) ? value : [];

// 값 목록 중 가장 많이 나온 값을 돌려줍니다(동률이면 먼저 나온 값). 빈 값(""/null/undefined)도
// 하나의 값으로 취급합니다 — 이어쓰기 기능에서 "학생들이 이미 저장해둔 값 중 다수결로 공통
// 기본값을 고르는 데" 씁니다.
function modeValue(values) {
  const counts = new Map();
  let best, bestCount = 0;
  for (const raw of values) {
    const key = raw ?? "";
    const count = (counts.get(key) || 0) + 1;
    counts.set(key, count);
    if (count > bestCount) { bestCount = count; best = raw; }
  }
  return best;
}
const todayIso = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const todayDay = () => DAYS[(new Date().getDay() + 6) % 7];
const app = document.getElementById("app");

let state = { teachers: [], students: [], periods: [], schedules: [], materials: DEFAULT_MATERIALS, units: DEFAULT_UNITS, records: [], confirmations: [], comments: [], academicEvents: [] };
let session = null;
let route = "home";
// 노트북/큰 화면에서 좌우 여백 없이 꽉 채워 보고 싶을 때 켜는 넓게 보기.
// 기기별로 다를 수 있어서 localStorage에만 저장(서버 동기화 안 함).
let wideView = false;
try { wideView = localStorage.getItem("eagle-wide-view") === "1"; } catch { wideView = false; }
let selectedPeriod = "1교시";
let selectedStudents = new Set();
let selectedDraftIds = new Set();
let modal = null;
let searchRenderTimer = null;
let listenersReady = false;
let studentViewDate = todayIso();
let calendarMonth = todayIso().slice(0, 7);
// 형제/자매가 같은 계정으로 로그인해도 서로의 알림장을 볼 수 있게 하는
// "지금 보고 있는 학생" 상태입니다. null이면 로그인한 본인 자신을 봅니다.
let activeStudentId = null;
// 관리자 화면 "학생" 표 검색/필터 상태. 모달이 아니라 항상 떠 있는 표라서
// modal 객체가 아니라 이렇게 별도 전역 변수로 둡니다.
let adminStudentQuery = "";
let adminStudentGrade = "";
let adminStudentSchool = "";
let adminStudentStatus = "재원";
let trashExpanded = false;
let syncStatus = "불러오는 중";

window.addEventListener("error", (event) => {
  const message = event.message || "알 수 없는 오류";
  const location = event.lineno ? ` (${event.lineno}:${event.colno || 0})` : "";
  document.body.insertAdjacentHTML("afterbegin", `<div class="runtime-error">앱 오류: ${escapeHtml(message + location)}</div>`);
});

// =========================================================
// 로그인 아이디 ↔ Supabase Auth 이메일 변환 (한글 아이디도 처리 가능하도록
// UTF-8 바이트를 16진수로 인코딩). 실제로 발송되지 않는 내부 전용 주소이며,
// supabase/functions/_shared/login-email.ts 와 반드시 같은 로직이어야 합니다.
// =========================================================
function loginIdToEmail(loginId) {
  const bytes = new TextEncoder().encode(loginId.trim());
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  return `u${hex}@eaglemath.local`;
}

function normalizeLessonType(value = "정규") {
  if (value === "대타") return "특강";
  if (value === "개별") return "개별지도";
  return LESSON_TYPES.includes(value) ? value : "정규";
}

function normalizeAttendance(value = "정시출석") {
  if (value === "출석" || value === "보강") return "정시출석";
  return ATTENDANCE.includes(value) ? value : "정시출석";
}

function normalizeHomework(value = "완벽") {
  const map = {
    "100%": "완벽", "75%": "잘함", "50%": "보통", "25%": "부족", "0%": "미완료",
    "클리어": "완벽", "오답수정중": "잘함", "과제진행중": "보통", "과제안함": "미완료"
  };
  const next = map[value] || value;
  return HOMEWORK.includes(next) ? next : "완벽";
}

function showMessage(message) {
  window.alert(message);
}

// =========================================================
// 서버 데이터 로딩 — RLS가 role별로 보이는 행을 알아서 걸러주므로
// 클라이언트는 항상 "전체 조회"만 하면 됩니다.
// =========================================================
async function loadAllData() {
  if (session?.role === "parent") {
    const [events, kids, staffDirectory] = await Promise.all([supabase.from("academic_events").select("*"), supabase.rpc("academy_children"), supabase.from("staff_directory").select("id,name,role")]);
    state.teachers = (staffDirectory.data || []).map(r => ({id:r.id,name:r.name,role:r.role,active:true}));
    syncStatus = [events,kids,staffDirectory].some(r=>r.error) ? "일부 정보 연결 실패 · 새로고침해주세요" : `Supabase 연결됨 · ${formatKoreanDate(todayIso())}`;
    state.academicEvents = (events.data || []).map(r => ({id:r.id,title:r.title,startDate:r.start_date,endDate:r.end_date,type:r.type,visibility:r.visibility,note:r.note||"",audience:r.audience||"all",target:r.target||{}}));
    state.students = (kids.data || []).map(r => ({id:r.id,name:r.name,schoolYear:r.school_year,schoolName:r.school_name}));
    return;
  }
  const [profilesRes, staffDirRes, studentsRes, periodsRes, schedulesRes, materialsRes, unitsRes, eventsRes, recordsRes, confirmationsRes, commentsRes] = await Promise.all([
    supabase.from("profiles").select("*"),
    supabase.from("staff_directory").select("*"),
    supabase.from("students").select("*"),
    supabase.from("periods").select("*"),
    supabase.from("schedules").select("*"),
    supabase.from("materials").select("*"),
    supabase.from("units").select("*"),
    supabase.from("academic_events").select("*"),
    session?.type === "student" ? supabase.rpc("academy_legacy_records") : supabase.from("lesson_records").select("*"),
    supabase.from("record_confirmations").select("*"),
    supabase.from("record_comments").select("*")
  ]);

  const errors = [profilesRes, staffDirRes, studentsRes, periodsRes, schedulesRes, materialsRes, unitsRes, eventsRes, recordsRes, confirmationsRes, commentsRes]
    .map((res) => res.error).filter(Boolean);
  if (errors.length) {
    console.error("loadAllData errors", errors);
    syncStatus = `일부 데이터 로드 실패 · ${errors[0].message}`;
  } else {
    syncStatus = `Supabase 연결됨 · ${formatKoreanDate(todayIso())}`;
  }

  const teacherMap = new Map();
  toList(staffDirRes.data).forEach((row) => {
    teacherMap.set(row.id, { id: row.id, name: row.name, role: row.role, loginId: "", phone: "", active: true, mustChangePassword: false });
  });
  toList(profilesRes.data).filter((p) => !["student","parent"].includes(p.role)).forEach((row) => {
    teacherMap.set(row.id, {
      id: row.id, name: row.name, role: row.role, loginId: row.login_id, phone: row.phone || "",
      active: row.active, mustChangePassword: row.must_change_password
    });
  });
  state.teachers = Array.from(teacherMap.values());

  const profileById = new Map(toList(profilesRes.data).map((p) => [p.id, p]));
  state.students = toList(studentsRes.data).map((row) => {
    const profile = profileById.get(row.id) || {};
    return {
      id: row.id, name: profile.name || "", birthday4: row.birthday4 || "", schoolYear: row.school_year || "",
      schoolName: row.school_name || "", studentPhone: row.student_phone || "", parentPhone: row.parent_phone || "",
      parentName: row.parent_name || "", parentRelation: row.parent_relation || "",
      parent2Phone: row.parent2_phone || "", parent2Name: row.parent2_name || "", parent2Relation: row.parent2_relation || "",
      enrolledOn: row.enrolled_on || "",
      loginId: profile.login_id || "", studyPlans: toList(row.study_plans),
      familyId: row.family_id || "",
      status: row.status || "재원",
      active: profile.active !== false
    };
  }).sort((a, b) => a.name.localeCompare(b.name, "ko"));
  // 학생 목록을 이름 가나다순으로 한 번만 정렬해두면, 관리자 학생 표/시간표 배정/
  // 교재 일괄 설정 등 state.students를 그대로 나열하는 모든 화면이 자동으로
  // 가나다순으로 보입니다(등록한 순서가 아니라).

  state.periods = toList(periodsRes.data).map((row) => ({
    id: row.id, name: row.name, startTime: (row.start_time || "").slice(0, 5), endTime: (row.end_time || "").slice(0, 5),
    active: row.active, order: row.order
  }));

  state.schedules = toList(schedulesRes.data).map((row) => ({
    id: row.id, studentId: row.student_id, day: row.day, period: row.period,
    lessonType: row.lesson_type, teacherIds: toList(row.teacher_ids)
  }));

  state.materials = [...new Set([...DEFAULT_MATERIALS, ...toList(materialsRes.data).map((row) => row.name)])];
  state.units = [...new Set([...DEFAULT_UNITS, ...toList(unitsRes.data).map((row) => row.name)])];

  state.academicEvents = toList(eventsRes.data).map((row) => ({
    id: row.id, title: row.title, startDate: row.start_date, endDate: row.end_date,
    type: row.type, visibility: row.visibility, note: row.note || "",
    audience: row.audience || "all", target: row.target || {}
  }));

  state.records = toList(recordsRes.data).map((row) => ({
    id: row.id, groupId: row.group_id, studentIds: [row.student_id], lessonDate: row.lesson_date,
    period: row.period, lessonType: normalizeLessonType(row.lesson_type), attendance: normalizeAttendance(row.attendance),
    homework: normalizeHomework(row.homework), focus: row.focus || "", material: row.material || "", unit: row.unit || "",
    content: row.content || "", assignment: row.assignment || "", parentMessage: row.parent_message || "",
    studentMessage: row.student_message || "", keywords: row.keywords || "", testName: row.test_name || "", testScore: "",
    nextPlan: row.next_plan || "", createdBy: row.created_by, updatedBy: row.updated_by, version: row.version,
    hidden: row.hidden, hiddenBy: row.hidden_by, hiddenAt: row.hidden_at, createdAt: row.created_at, updatedAt: row.updated_at,
    isDraft: row.is_draft === true
  }));

  state.confirmations = toList(confirmationsRes.data).map((row) => ({
    id: row.id, recordId: row.record_id, studentId: row.student_id, version: row.version,
    keywords: toList(row.keywords), assignmentConfirmed: row.assignment_confirmed,
    assignmentConfirmedAt: row.assignment_confirmed_at, confirmedAt: row.confirmed_at
  }));

  state.comments = toList(commentsRes.data).map((row) => ({
    id: row.id, recordId: row.record_id, studentId: row.student_id,
    authorId: row.author_id, authorRole: row.author_role, content: row.content,
    teacherConfirmedAt: row.teacher_confirmed_at, teacherConfirmedBy: row.teacher_confirmed_by,
    adminConfirmedAt: row.admin_confirmed_at, adminConfirmedBy: row.admin_confirmed_by,
    createdAt: row.created_at
  })).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

// 관리자 전용 Edge Function 호출 (service_role 키가 필요한 계정 생성/비밀번호
// 재설정만 서버에서 처리). 호출자의 세션 토큰은 supabase-js가 자동으로 붙입니다.
async function invokeAdmin(name, body) {
  // Default app password; encode short passwords consistently before Auth calls.
  if (name === "admin-create-user") {
    body = { ...body, password: body.password?.trim() || "1234" };
  }
  if (["admin-create-user", "admin-reset-password"].includes(name)) {
    const password = name === "admin-create-user" ? body.password : body.newPassword?.trim();
    if (!password || password.length < 4) return { data: null, error: "비밀번호는 4자리 이상으로 입력해주세요." };
  }
  if(name==='admin-create-user')body={...body,password:authPassword(body.password)};
  if(name==='admin-reset-password')body={...body,newPassword:authPassword(body.newPassword)};
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let message = error.message || "요청 실패";
    try {
      const parsed = await error.context?.json();
      if (parsed?.error) message = parsed.error;
    } catch { /* ignore */ }
    return { data: null, error: message };
  }
  if (data?.error) return { data: null, error: data.error };
  return { data, error: null };
}

function teacherName(teacherId) {
  return toList(state.teachers).find(t => t.id === teacherId)?.name || "알 수 없음";
}

function studentName(studentId) {
  return toList(state.students).find(s => s.id === studentId)?.name || "알 수 없음";
}

// 학생 화면에서 "지금 보고 있는 학생"의 id. 형제/자매를 전환하지 않았으면
// 로그인한 본인(session.id)입니다.
function currentStudentId() {
  return activeStudentId || session.id;
}

// 로그인한 학생과 같은 family_id를 가진 형제/자매 목록(본인 포함, 이름순).
// family_id가 없으면 본인만 담긴 배열을 돌려줍니다.
function familySiblings() {
  const me = toList(state.students).find(s => s.id === session.id);
  if (!me) return [];
  if (!me.familyId) return [me];
  return toList(state.students)
    .filter(s => s.familyId === me.familyId)
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

function currentUserName() {
  return session?.name || "";
}

function canAdmin() {
  return session?.role === "admin" || session?.role === "deputy";
}

function canTeacher() {
  return ["admin", "deputy", "teacher", "assistant"].includes(session?.role);
}

function periodOptions() {
  const periods = orderedPeriods()
    .filter(period => period.active)
    .map(period => period.name);
  return periods.length ? periods : DEFAULT_PERIODS;
}

// 화면에 "1교시" 대신 시작/종료 시간을 위아래 두 줄(각 4자리 숫자)로 보여줍니다.
// 저장/매칭용 값(교시 이름)은 그대로 두고 화면 표시만 바꾸는 용도라, data-period 등에는
// 원래 이름을 계속 씁니다. 버튼 innerHTML로 바로 쓰이므로 여기서 escapeHtml 처리합니다.
function periodTimeLabel(name) {
  const period = toList(state.periods).find(item => item.name === name);
  if (!period?.startTime || !period?.endTime) return escapeHtml(name);
  const compact = (t) => t.replace(":", "");
  return `<span class="period-time-line">${compact(period.startTime)}</span><span class="period-time-line">${compact(period.endTime)}</span>`;
}

// 문장 속에 한 줄로 끼워 넣을 때 쓰는 버전 (예: "0200-0250 · 김민준").
function periodTimeInline(name) {
  const period = toList(state.periods).find(item => item.name === name);
  if (!period?.startTime || !period?.endTime) return escapeHtml(name);
  const compact = (t) => t.replace(":", "");
  return `${compact(period.startTime)}-${compact(period.endTime)}`;
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function parseScore(raw) {
  const text = String(raw || "").trim();
  const match = text.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (!match) return { raw: text, accuracy: null, display: text ? `${text}점` : "" };
  const correct = Number(match[1]);
  const total = Number(match[2]);
  if (!total) return { raw: text, accuracy: null, display: text };
  const accuracy = Math.round((correct / total) * 100);
  return { raw: text, accuracy, display: `${correct}/${total} · 정답률 ${accuracy}%` };
}

function formatPhone(value = "") {
  const digits = String(value).replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}

function isValidPhone(value = "") {
  return /^010-\d{4}-\d{4}$/.test(value);
}

function phoneTail(value = "") {
  return (value.match(/\d/g) || []).join("").slice(-4);
}

function addDays(dateText, amount) {
  const date = new Date(`${dateText}T00:00:00`);
  date.setDate(date.getDate() + amount);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function formatKoreanDate(dateText) {
  const date = new Date(`${dateText}T00:00:00`);
  const day = ["일", "월", "화", "수", "목", "금", "토"][date.getDay()];
  return `${dateText} ${day}요일`;
}

function uniqueRecordDates(records) {
  return [...new Set(toList(records).map(record => record.lessonDate).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
}

function moveToRecordDate(records, direction) {
  const dates = uniqueRecordDates(records);
  if (!dates.length) return studentViewDate;
  if (!dates.includes(studentViewDate)) {
    if (direction < 0) return dates.filter(date => date < studentViewDate).pop() || dates[dates.length - 1];
    return dates.find(date => date > studentViewDate) || dates[0];
  }
  const index = dates.indexOf(studentViewDate);
  const nextIndex = direction < 0
    ? Math.max(0, index - 1)
    : Math.min(dates.length - 1, index + 1);
  return dates[nextIndex];
}

function keywordList(record) {
  return String(record.keywords || "")
    .split(/[,\n]/)
    .map(item => item.trim())
    .filter(Boolean);
}

function formatTest(value = "", legacyScore = "") {
  const text = String(value || "").trim();
  const combined = [text, legacyScore].filter(Boolean).join(" ").trim();
  if (!combined) return "";
  const fraction = combined.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (fraction) {
    const correct = Number(fraction[1]);
    const total = Number(fraction[2]);
    const accuracy = total ? Math.round((correct / total) * 100) : null;
    return accuracy === null ? combined : `${combined} · 정답률 ${accuracy}%`;
  }
  const score = combined.match(/(^|\s)(\d{1,3})(점)?($|\s)/);
  if (score) return score[3] ? combined : combined.replace(score[0], `${score[1]}${score[2]}점${score[4]}`);
  return combined;
}

// =========================================================
// 인증 (Supabase Auth)
// =========================================================
async function establishSession(userId) {
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
  if (error || !profile || !profile.active) return false;
  if (portal === "teacher" && !["admin","deputy","teacher","assistant"].includes(profile.role)) return false;
  if (portal === "student" && profile.role !== "student") return false;
  if (portal === "parent" && profile.role !== "parent") return false;
  session = {
    type: ["student","parent"].includes(profile.role) ? profile.role : "teacher",
    id: profile.id, name: profile.name, role: profile.role, mustChangePassword: profile.must_change_password
  };
  route = "home";
  selectedPeriod = "1교시";
  activeStudentId = null;
  return true;
}

async function login(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const loginId = form.get("loginId").trim();
  const password = authPassword(form.get("password"));
  const errorEl = document.getElementById("loginError");
  errorEl.textContent = "로그인 중...";
  let data, error;
  if (portal === "parent") {
    const result = await supabase.functions.invoke("academy-parent-login", { body: { loginId, password } });
    if (result.error || !result.data?.session) { errorEl.textContent = "학부모 아이디와 비밀번호를 확인해주세요. 가족 연결이 먼저 필요합니다."; return; }
    const signed = await supabase.auth.setSession(result.data.session); data = signed.data; error = signed.error;
  } else ({ data, error } = await supabase.auth.signInWithPassword({ email: loginIdToEmail(loginId), password }));
  if (error || !data?.user) {
    const code = error?.code || "";
    if (code === "invalid_credentials") {
      errorEl.textContent = "등록된 아이디 또는 비밀번호가 일치하지 않습니다. 관리자 계정 생성 시 설정한 비밀번호를 입력해주세요.";
    } else if (code === "email_not_confirmed") {
      errorEl.textContent = "계정 인증이 완료되지 않았습니다. Supabase에서 계정의 이메일 인증 상태를 확인해주세요.";
    } else if (error?.status === 429) {
      errorEl.textContent = "로그인 시도가 많습니다. 잠시 후 다시 시도해주세요.";
    } else if (!error?.status || error.status >= 500) {
      errorEl.textContent = "로그인 서버에 연결하지 못했습니다. 인터넷 연결과 서버 상태를 확인한 뒤 다시 시도해주세요.";
    } else {
      errorEl.textContent = `로그인 실패: ${error?.message || "인증 응답을 확인할 수 없습니다."}`;
    }
    return;
  }
  const ok = await establishSession(data.user.id);
  if (!ok) {
    await supabase.auth.signOut();
    errorEl.textContent = "계정을 확인할 수 없습니다. 관리자에게 문의해주세요.";
    return;
  }
  await loadAllData();
  render();
}

async function logout() {
  academy.reset();
  await supabase.auth.signOut();
  session = null;
  route = "home";
  selectedStudents.clear();
  activeStudentId = null;
  modal = null;
  render();
}

function render() {
  ensureGlobalListeners();
  if (!session) {
    enableMobileShell(portal === 'student' || portal === 'parent');
    app.innerHTML = renderLogin();
    document.getElementById("loginForm").addEventListener("submit", login);
    return;
  }
  // 학생·학부모는 휴대폰 전용 화면
  // 선생님도 기본은 휴대폰 화면, 'PC 버전'을 누르면 넓은 화면(wideView)으로 봅니다.
  const familyOnly = ['student','parent'].includes(session.role);
  enableMobileShell(familyOnly || !wideView);
  app.innerHTML = `
    <div class="app-shell">
      ${renderTopbar()}
      <main class="main ${wideView && !familyOnly ? "wide" : ""}">
        ${route === "home" ? academyHomeLink() : ""}
        ${renderRoute()}
      </main>
      ${modal ? renderModal() : ""}
    </div>
  `;
}

function ensureGlobalListeners() {
  if (listenersReady) return;
  document.addEventListener("click", handleGlobalClick);
  document.addEventListener("submit", handleGlobalSubmit);
  document.addEventListener("input", handleGlobalInput);
  document.addEventListener("input", rememberNoticeDraft);
  document.addEventListener("change", rememberNoticeDraft);
  listenersReady = true;
}

function academyHomeLink() {
  return `<a class="academy-home-link" href="https://xn--iq1bz5i14hba957v.kr/" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4.5 10v10a1 1 0 0 0 1 1H19a1 1 0 0 0 1-1V10" fill="white"/><path d="M16 6V3h3v6" fill="currentColor"/><path d="M1.5 11 12 2.5 22.5 11" stroke-width="2.6"/><path d="M10 21v-7h4v7" fill="#ffc44b"/></svg>독수리수학 홈페이지 ↗</a>`;
}

function renderLogin() {
  return `
    <main class="login-page">
      <section class="login-box">
        ${academyHomeLink()}
        <img class="login-logo" src="./logo.png" alt="독수리수학 로고" />
        <h1 class="login-title">수학이 너희를 자유케하리라</h1>
        <p class="login-subtitle">${{teacher:"원장·강사 로그인",student:"학생 로그인",parent:"학부모 로그인"}[portal] || "독수리수학 학습 알림장"}</p>
        <div class="ac-login-links"><a href="./teacher/">강사</a><a href="./student/">학생</a><a href="./parent/">학부모</a></div>
        <form id="loginForm" class="panel stack">
          <label>아이디 <input name="loginId" autocomplete="username" placeholder="아이디" required /></label>
          <label>비밀번호 <input name="password" type="password" autocomplete="current-password" placeholder="비밀번호" required /></label>
          <p id="loginError" class="error small"></p>
          <button class="primary" type="submit">로그인</button>
        </form>
        <p class="login-guide-link"><a href="./guide/#${portal === "parent" ? "parent" : portal === "teacher" ? "teacher" : "student"}">📖 처음이세요? 사용 안내 보기</a></p>
      </section>
    </main>
  `;
}

function renderTopbar() {
  const familyPortal = ['student','parent'].includes(session.role);
  const roleLabel = {student:'학생',parent:'학부모',admin:'관리자',deputy:'부원장',teacher:'강사',assistant:'조교'}[session.role] || '';
  const childName = session.role === 'parent' ? academy.currentChildName() : '';
  const identity = `<div class="login-identity" aria-label="로그인 정보"><strong>${escapeHtml(currentUserName())}</strong><span>${roleLabel} 로그인</span>${childName ? `<small>보고 있는 자녀 · ${escapeHtml(childName)}</small>` : ''}</div>`;
  const nav = (target, label) => `<button class="${route === target ? 'primary' : 'ghost'}" data-route="${target}" ${route === target ? 'aria-current="page"' : ''}>${label}</button>`;
  // 연결 상태는 작은 아이콘으로만 표시(마우스를 올리면 자세한 문구)
  const syncIcon = syncStatus.startsWith('Supabase 연결됨') ? '🟢' : syncStatus === '불러오는 중' ? '⏳' : '⚠️';
  const sync = `<span class="sync-dot" title="${escapeHtml(syncStatus)}" aria-label="${escapeHtml(syncStatus)}">${syncIcon}</span>`;
  return `
    <header class="topbar tb ${familyPortal ? 'ac-student-topbar' : ''} ${wideView && !familyPortal ? 'tb-wide' : ''}">
      <div class="tb-head">
        <div class="tb-brand">
          <img src="./logo.png" alt="독수리수학 로고" />
          <strong class="tb-slogan">수학이 너희를 자유케하리라</strong>
        </div>
        <div class="tb-id">${identity}${sync}${familyPortal ? '' : `<span class="tb-mini-links"><button type="button" class="tb-mini" data-action="toggleWideView" title="${wideView ? '휴대폰 화면으로 보기' : '컴퓨터에서 넓게 보기'}">${wideView ? '모바일' : 'PC 버전'}</button><button type="button" class="tb-mini" data-action="logout">나가기</button></span>`}</div>
      </div>
      <nav class="topnav" aria-label="메뉴">
        ${nav('home','홈')}
        ${canTeacher() ? nav('academy_class','오늘 수업') : ''}
        ${canTeacher() && route === 'teacher' ? nav('teacher','강사 수업기록') : ''}
        ${nav('academy_inbox','과제·질문')}
        ${canTeacher() ? nav('academy_growth','성장기록') : ''}
        ${canTeacher() ? nav('academy_comments', `더블체크${academy.doubleCheckCount() ? ` · ${academy.doubleCheckCount()}` : ''}`) : ''}
        ${canAdmin() ? nav('students','학생정보') + nav('admin','관리') : ''}
        ${session.type === 'student' && session.role !== 'parent' ? nav('academy_learning','학습 정리') : ''}
        ${session.type === 'student' ? nav('student','알림장') : ''}
        <a class="nav-link-button" href="./grading/${portal ? `?p=${portal}` : ''}">자동채점</a>
        ${familyPortal ? '<button class="ghost" data-action="logout">나가기</button>' : ''}
      </nav>
    </header>
  `;
}

function routeLabel() {
  if (route.startsWith("academy_")) return ({academy_class:"오늘 수업",academy_inbox:"과제·질문",academy_growth:"성장기록",academy_comments:"더블체크",academy_learning:"오늘의 학습"})[route] || "홈";
  if (route === "home") return "홈";
  if (route === "students") return "학생 정보 · 로그인 아이디";
  if (route === "admin") return "관리자/부원장 전체 관리";
  if (route === "teacher") return "강사 수업기록";
  return "학생/학부모 알림장";
}

function comparePeriodsByTime(a, b) {
  const aStart = a.startTime || "99:99";
  const bStart = b.startTime || "99:99";
  return aStart.localeCompare(bStart)
    || (a.endTime || "99:99").localeCompare(b.endTime || "99:99")
    || String(a.name).localeCompare(String(b.name), "ko");
}

function orderedPeriods() {
  return [...toList(state.periods)].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

function computeTimeSortedOrder(periods) {
  return [...toList(periods)].sort(comparePeriodsByTime).map((period, index) => ({ id: period.id, order: index }));
}

async function persistPeriodOrder(orderList) {
  await Promise.all(orderList.map(({ id: periodId, order }) => supabase.from("periods").update({ order }).eq("id", periodId)));
}

async function sortPeriodsByTime() {
  await persistPeriodOrder(computeTimeSortedOrder(state.periods));
  await loadAllData();
}

async function movePeriod(periodId, direction) {
  const periods = orderedPeriods();
  const index = periods.findIndex(period => period.id === periodId);
  const targetIndex = index + direction;
  if (index < 0 || targetIndex < 0 || targetIndex >= periods.length) return;
  [periods[index], periods[targetIndex]] = [periods[targetIndex], periods[index]];
  await persistPeriodOrder(periods.map((period, order) => ({ id: period.id, order })));
  await loadAllData();
}

function dateDayName(date) {
  const day = new Date(`${date}T12:00:00`).getDay();
  return DAYS[(day + 6) % 7];
}

function monthDates(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(year, monthNumber - 1, 1);
  const start = new Date(year, monthNumber - 1, 1 - first.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  });
}

function eventsOnDate(date, parentView = false) {
  return toList(state.academicEvents).filter(item => (!parentView || item.visibility !== "내부") && date >= item.startDate && date <= item.endDate);
}

function holidayOnDate(date) {
  if (typeof date !== "string" || date.length < 10) return "";
  const recurring = {
    "01-01": "신정", "03-01": "삼일절", "05-05": "어린이날", "06-06": "현충일",
    "07-17": "제헌절", "08-15": "광복절", "10-03": "개천절", "10-09": "한글날", "12-25": "성탄절"
  };
  return KOREAN_HOLIDAYS[date] || recurring[date.slice(5)] || "";
}

function schedulesOnDate(date, studentId = "", teacherId = "") {
  if (eventsOnDate(date).some(item => ["휴원", "공휴일"].includes(item.type))) return [];
  return toList(state.schedules).filter(item => item.day === dateDayName(date)
    && (!studentId || item.studentId === studentId)
    && (!teacherId || toList(item.teacherIds).includes(teacherId)));
}

function moveMonth(month, delta) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function renderCalendar({ studentId = "", teacherId = "", parentView = false } = {}) {
  const dates = monthDates(calendarMonth);
  const recordScope = toList(state.records).filter(record => !record.hidden
    && (!studentId || toList(record.studentIds).includes(studentId))
    && (!teacherId || record.createdBy === teacherId));
  return `
    <section class="panel calendar-panel">
      <div class="between calendar-head">
        <button data-action="moveCalendarMonth" data-delta="-1">‹</button>
        <div><h2 class="section-title">${Number(calendarMonth.slice(5))}월 수업 달력</h2><button class="link-button" data-action="goCalendarToday">오늘로</button></div>
        <button data-action="moveCalendarMonth" data-delta="1">›</button>
      </div>
      <div class="calendar-weekdays">${["일","월","화","수","목","금","토"].map((day, index) => `<span class="${index === 0 ? "sunday" : index === 6 ? "saturday" : ""}">${day}</span>`).join("")}</div>
      <div class="calendar-grid">
        ${dates.map(date => {
          const schedules = schedulesOnDate(date, studentId, teacherId);
          const records = recordScope.filter(record => record.lessonDate === date);
          const events = eventsOnDate(date, parentView);
          const holiday = holidayOnDate(date);
          const weekDay = new Date(`${date}T12:00:00`).getDay();
          const outside = !date.startsWith(calendarMonth);
          return `<button class="calendar-day ${outside ? "outside" : ""} ${date === todayIso() ? "today" : ""} ${weekDay === 0 ? "sunday" : weekDay === 6 ? "saturday" : ""}" data-action="openCalendarDay" data-date="${date}" data-student-id="${studentId}">
            <span class="calendar-number">${Number(date.slice(8))}</span>
            ${holiday ? `<span class="calendar-holiday">${escapeHtml(holiday)}</span>` : ""}
            ${events.slice(0, 1).map(item => `<span class="calendar-event">${escapeHtml(item.title)}</span>`).join("")}
            ${records.length ? `<span class="calendar-record">학습 ${records.length}</span>` : schedules.length ? `<span class="calendar-scheduled">수업 ${schedules.length}</span>` : ""}
          </button>`;
        }).join("")}
      </div>
      <div class="calendar-legend"><span><i class="dot scheduled"></i>예정 수업</span><span><i class="dot recorded"></i>학습 기록</span><span><i class="dot event"></i>학사일정</span></div>
      ${parentView ? `<p class="policy-note">개인 사정으로 인한 결석은 보충 대상이 아닙니다. 학원에서 학습상 필요하다고 판단한 경우에만 별도로 안내드립니다.</p>` : ""}
    </section>`;
}

function renderCalendarDay() {
  const date = modal.date;
  const studentId = modal.studentId || "";
  const teacherId = session.type === "teacher" && !canAdmin() ? session.id : "";
  const schedules = schedulesOnDate(date, studentId, teacherId);
  const records = toList(state.records).filter(record => !record.hidden && record.lessonDate === date && (!studentId || toList(record.studentIds).includes(studentId)));
  const events = eventsOnDate(date, session.type === "student");
  const holiday = holidayOnDate(date);
  const query = modal.query || "";
  // 날짜가 지났어도(오늘이 아니어도) "오늘 수업" 화면처럼 교시별로 나눠서 학생을
  // 고를 수 있어야 해서, 그 날짜에 실제로 수업이 있는 교시만 탭으로 보여줍니다.
  // 탭이 없으면(그 날짜에 예정 수업이 아예 없으면) 예정 학생 없이 검색만 가능합니다.
  const allPeriods = periodOptions();
  const dayPeriods = allPeriods.filter(p => schedules.some(s => s.period === p));
  if (dayPeriods.length && !dayPeriods.includes(modal.calendarPeriod)) modal.calendarPeriod = dayPeriods[0];
  const periodSchedules = dayPeriods.length ? schedules.filter(s => s.period === modal.calendarPeriod) : schedules;
  const scheduledIds = [...new Set(periodSchedules.map(item => item.studentId))];
  const searchedStudents = canTeacher() && query ? toList(state.students).filter(student => student.active && (`${student.name} ${student.loginId} ${student.parentPhone} ${student.parent2Phone} ${student.studentPhone}`).includes(query)).slice(0, 10) : [];
  return `<div class="stack"><div class="between"><h2 class="section-title">${formatKoreanDate(date)}</h2><button data-action="closeModal">닫기</button></div>
    ${holiday ? `<div class="event-card holiday-card"><strong>${escapeHtml(holiday)}</strong><span>대한민국 공휴일</span></div>` : ""}
    ${events.map(item => `<div class="event-card"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.type)}${item.note ? ` · ${escapeHtml(item.note)}` : ""}</span></div>`).join("")}
    ${canTeacher() ? `<section class="stack calendar-student-select"><div class="between"><div><strong>이 날짜의 학생 선택</strong><div class="muted small">교시를 골라 예정 학생을 확인하거나, 검색해서 다른 학생도 함께 선택할 수 있어요.</div></div><div class="toolbar">${scheduledIds.length ? `<button data-action="selectCalendarScheduled" data-ids="${escapeHtml(scheduledIds.join(","))}">예정 학생 전체 선택</button>` : ""}<span class="badge">${selectedStudents.size}명 선택</span></div></div>
      ${dayPeriods.length ? `<div class="tabs">${dayPeriods.map(p => `<button class="${p === modal.calendarPeriod ? "selected" : ""}" data-action="pickCalendarPeriod" data-cal-period="${p}">${periodTimeLabel(p)}</button>`).join("")}</div>` : ""}
      ${scheduledIds.length ? `<div class="student-picker">${scheduledIds.map(idValue => { const student = state.students.find(item => item.id === idValue); return student ? `<button class="student-button ${selectedStudents.has(idValue) ? "selected" : ""}" data-action="pickCalendarStudent" data-id="${idValue}">${escapeHtml(student.name)}<span>예정 수업</span></button>` : ""; }).join("")}</div>` : `<div class="muted small">${dayPeriods.length ? "이 교시에 예정된 학생이 없습니다." : "예정된 학생이 없습니다."} 아래에서 다른 학생을 검색하세요.</div>`}
      <input data-action="searchCalendarStudent" value="${escapeHtml(query)}" placeholder="당일 수업이 아닌 학생도 이름·아이디로 검색" />
      ${searchedStudents.length ? `<div class="student-picker">${searchedStudents.map(student => `<button class="student-button ${selectedStudents.has(student.id) ? "selected" : ""}" data-action="pickCalendarStudent" data-id="${student.id}">${escapeHtml(student.name)}<span>${scheduledIds.includes(student.id) ? "예정 학생" : "추가 학생"}</span></button>`).join("")}</div>` : ""}
      <div class="form-actions"><button data-action="clearSelection" ${selectedStudents.size ? "" : "disabled"}>선택 해제</button><button class="primary" data-action="openCalendarRecord" ${selectedStudents.size ? "" : "disabled"}>선택 학생 함께 기록</button></div>
    </section>` : schedules.length ? `<div class="stack"><strong>예정 수업</strong>${schedules.map(item => `<div class="schedule-line"><span>${periodTimeInline(item.period)} · ${escapeHtml(studentName(item.studentId))}</span><span class="badge">${escapeHtml(item.lessonType)}</span></div>`).join("")}</div>` : ""}
    ${records.length ? `<div class="stack"><strong>학습 이력</strong>${session.type === "student" ? renderStudentDailyNotices(records) : renderRecordList(records, canTeacher())}</div>` : ""}
    ${!holiday && !events.length && !schedules.length && !records.length && !canTeacher() ? `<div class="empty">등록된 일정이나 학습기록이 없습니다.</div>` : ""}</div>`;
}

function renderRoute() {
  if (route === "home" || route.startsWith("academy_")) return academy.render(route);
  if (session.role === "parent") return academy.render("academy_learning");
  if (route === "students" && canAdmin()) return renderStudentDirectory();
  if (route === "admin" && canAdmin()) return renderAdmin();
  if (route === "student") return renderStudent();
  return renderTeacher();
}

function renderTeacher() {
  const day = todayDay();
  const teacherSchedules = toList(state.schedules).filter(s => s.day === day && toList(s.teacherIds).includes(session.id));
  const allPeriods = periodOptions();
  const periods = allPeriods.filter(p => teacherSchedules.some(s => s.period === p));
  const activePeriods = periods.length ? periods : allPeriods.slice(0, 3);
  if (!activePeriods.includes(selectedPeriod)) selectedPeriod = activePeriods[0];
  const periodSchedules = teacherSchedules.filter(s => s.period === selectedPeriod);
  const scheduledStudents = periodSchedules.map(s => toList(state.students).find(st => st.id === s.studentId)).filter(Boolean);
  const recentRecords = toList(state.records)
    .filter(r => !r.hidden)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8);

  return `
    <div class="grid teacher-dashboard">

      ${renderUnwrittenPanel(session.id)}
      ${renderParentCommentInbox()}
      ${renderCalendar({ teacherId: session.id })}
      <section class="panel stack today-class-panel">
        <div class="between">
          <div>
            <h2 class="section-title">오늘 수업</h2>
            <div class="muted small">${todayIso()} · ${day}요일 · 모든 학생 검색/작성 가능</div>
          </div>
          <button class="blue" data-action="openQuickRecord">학생 검색 작성</button>
        </div>
        <div class="tabs">
          ${activePeriods.map(p => `<button class="${p === selectedPeriod ? "selected" : ""}" data-period="${p}">${periodTimeLabel(p)}</button>`).join("")}
        </div>
        ${scheduledStudents.length ? `
          <div class="between">
            <strong>${selectedPeriod} 학생</strong>
            <div class="toolbar">
              <button data-action="selectAllPeriod">전체 선택</button>
              <button data-action="clearSelection">전체 해제</button>
              <span class="badge">${selectedStudents.size}명 선택됨</span>
            </div>
          </div>
          <div class="student-picker">
            ${scheduledStudents.map(student => renderStudentButton(student, selectedStudents.has(student.id))).join("")}
          </div>
          <button class="primary" data-action="openBulkRecord" ${selectedStudents.size ? "" : "disabled"}>선택 학생 일괄 기록</button>
        ` : `<div class="empty">오늘 ${selectedPeriod}에 배정된 학생이 없습니다. 보충 학생은 검색해서 작성할 수 있어요.</div>`}
      </section>
      <section class="panel recent-records-panel">
        <div class="between">
          <h2 class="section-title">최근 작성 기록</h2>
          <span class="muted small">강사는 모든 학생 기록을 볼 수 있어요</span>
        </div>
        ${renderRecordList(recentRecords, true)}
      </section>
    </div>
  `;
}

function renderPasswordPanel() {
  return `
    <section class="panel stack password-panel">
      <strong>최초 로그인 비밀번호 변경</strong>
      <div class="muted small">4자리 이상으로 새 비밀번호를 정해주세요.</div>
      <form class="grid two" data-form="changePassword">
        <label>새 비밀번호 <input name="password" type="password" autocomplete="new-password" minlength="4" required /></label>
        <label>새 비밀번호 확인 <input name="confirm" type="password" autocomplete="new-password" minlength="4" required /></label>
        <button class="primary" type="submit">변경</button>
      </form>
    </section>
  `;
}

// 오늘 요일 시간표에 배정된 학생 중, 오늘 날짜로 학습기록이 아직 하나도
// 없는 학생 목록. teacherId를 주면 그 선생님 담당 수업만, 안 주면 전체.
function todayUnwrittenStudents(teacherId = "") {
  const day = todayDay();
  const today = todayIso();
  const scheduledIds = [...new Set(
    toList(state.schedules)
      .filter(s => s.day === day && (!teacherId || toList(s.teacherIds).includes(teacherId)))
      .map(s => s.studentId)
  )];
  const writtenIds = new Set(
    toList(state.records)
      .filter(r => !r.hidden && r.lessonDate === today)
      .flatMap(r => toList(r.studentIds))
  );
  return scheduledIds
    .filter(id => !writtenIds.has(id))
    .map(id => toList(state.students).find(s => s.id === id))
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

// 다른 독수리수학 관리프로그램의 "수업일지 안 쓴 학생" 위젯 참고 — 오늘
// 수업이 있는데 아직 기록을 안 쓴 학생을 한눈에 보여주고, 클릭 한 번으로
// 바로 그 학생 기록 작성 화면으로 이동합니다.
function renderUnwrittenPanel(teacherId = "") {
  const unwritten = todayUnwrittenStudents(teacherId);
  return `
    <section class="panel stack">
      <div class="between">
        <h2 class="section-title">📝 오늘 수업일지</h2>
        ${unwritten.length ? `<span class="badge warn">미작성 ${unwritten.length}명</span>` : `<span class="badge good">전부 작성 완료</span>`}
      </div>
      ${unwritten.length ? `
        <div class="muted small">이름을 누르면 바로 그 학생 기록 작성 화면으로 이동합니다.</div>
        <div class="student-picker">
          ${unwritten.map(student => `<button type="button" class="student-button" data-action="pickUnwrittenStudent" data-id="${student.id}">${escapeHtml(student.name)}<span>${escapeHtml(student.loginId)}</span></button>`).join("")}
        </div>
      ` : `<div class="empty">오늘 배정된 학생은 모두 기록을 작성했어요.</div>`}
    </section>
  `;
}

// 학부모/학생이 남긴 코멘트 중, 강사·원장 둘 다 확인하지 않은 것들.
// 다른 독수리수학 관리프로그램의 "학부모 코멘트" 수신함을 참고했습니다.
function unresolvedComments() {
  return toList(state.comments)
    .filter(c => c.authorRole === "student")
    .filter(c => !(c.teacherConfirmedAt && c.adminConfirmedAt))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

// 강사가 저장한 기록은 임시저장(초안) 상태로 시작해서 관리자/부원장이
// 발행해야 학부모에게 보입니다. 여기서 한 건씩 또는 여러 건을 한꺼번에
// 발행할 수 있습니다.
function draftRecords() {
  return toList(state.records)
    .filter(r => r.isDraft && !r.hidden)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

function renderDraftRecordsPanel() {
  if (!canAdmin()) return "";
  const drafts = draftRecords();
  return `
    <section class="panel stack">
      <div class="between">
        <h2 class="section-title">🗂️ 임시저장 목록</h2>
        ${drafts.length ? `<span class="badge warn">발행 대기 ${drafts.length}건</span>` : `<span class="badge good">발행 대기 없음</span>`}
      </div>
      ${drafts.length ? `
        <div class="toolbar">
          <button type="button" data-action="selectAllDrafts">전체 선택</button>
          <button type="button" data-action="clearDraftSelection">선택 해제</button>
          <button class="primary" type="button" data-action="publishSelectedDrafts" ${selectedDraftIds.size ? "" : "disabled"}>선택 ${selectedDraftIds.size}건 발행</button>
        </div>
        <div class="list">
          ${drafts.map(record => `
            <div class="between">
              <label class="row">
                <input type="checkbox" data-action="toggleDraftSelect" data-id="${record.id}" ${selectedDraftIds.has(record.id) ? "checked" : ""} />
                <span>${escapeHtml(record.lessonDate)} · ${escapeHtml(toList(record.studentIds).map(studentName).join(", "))} · 작성: ${escapeHtml(teacherName(record.createdBy))}</span>
              </label>
              <button type="button" data-action="publishRecord" data-id="${record.id}">발행</button>
            </div>
          `).join("")}
        </div>
      ` : `<div class="empty">발행 대기 중인 임시저장 기록이 없습니다.</div>`}
    </section>
  `;
}

function renderParentCommentInbox() {
  const unresolved = unresolvedComments();
  return `
    <section class="panel stack">
      <div class="between">
        <h2 class="section-title">💬 학부모 코멘트</h2>
        ${unresolved.length ? `<span class="badge warn">확인 필요 ${unresolved.length}건</span>` : `<span class="badge good">모두 확인 완료</span>`}
      </div>
      <div class="muted small">강사가 확인하고 원장(관리자/부원장)도 확인해야 이 목록에서 사라집니다.</div>
      ${unresolved.length ? `<div class="list">${unresolved.map(renderCommentInboxItem).join("")}</div>` : `<div class="empty">확인이 필요한 학부모 코멘트가 없습니다.</div>`}
    </section>
  `;
}

function renderCommentInboxItem(comment) {
  const record = toList(state.records).find(r => r.id === comment.recordId);
  return `
    <div class="stack comment-inbox-item">
      <div class="between">
        <strong>${escapeHtml(studentName(comment.studentId))}</strong>
        <span class="muted small">${record ? escapeHtml(record.lessonDate) : ""}</span>
      </div>
      <span>${escapeHtml(comment.content)}</span>
      <div class="toolbar">
        <span class="badge ${comment.teacherConfirmedAt ? "good" : "warn"}">강사 ${comment.teacherConfirmedAt ? "확인" : "미확인"}</span>
        <span class="badge ${comment.adminConfirmedAt ? "good" : "warn"}">원장 ${comment.adminConfirmedAt ? "확인" : "미확인"}</span>
        ${session.role === "teacher" && !comment.teacherConfirmedAt ? `<button data-action="confirmCommentTeacher" data-id="${comment.id}">강사 확인</button>` : ""}
        ${canAdmin() && !comment.adminConfirmedAt ? `<button data-action="confirmCommentAdmin" data-id="${comment.id}">원장 확인</button>` : ""}
      </div>
      <form class="comment-form row" data-form="addComment" data-record-id="${comment.recordId}" data-student-id="${comment.studentId}">
        <input name="content" placeholder="답글 남기기" />
        <button type="submit">답글</button>
      </form>
    </div>
  `;
}

function renderStudentButton(student, selected) {
  const schedule = toList(state.schedules).find(s => s.studentId === student.id && s.day === todayDay() && s.period === selectedPeriod);
  const progress = renderStudentProgress(student);
  return `
    <button class="student-button ${progress ? "progress-student-button" : ""} ${selected ? "selected" : ""}" data-student="${student.id}">
      ${escapeHtml(student.name)}
      <span>${schedule?.lessonType || "검색"} · ${student.loginId}</span>
      ${progress}
    </button>
  `;
}

function curriculumUnits(grade, term) {
  if (!grade || !term) return [];
  const semester = term === "2학기" ? "2" : "1";
  if (grade.startsWith("초")) return toList(state.units).filter(unit => unit.startsWith(`${grade}-${semester} `));
  if (grade.startsWith("중")) {
    const units = toList(state.units).filter(unit => unit.startsWith(`${grade} `));
    const splitAt = grade === "중1" ? 3 : 4;
    return term === "1학기" ? units.slice(0, splitAt) : units.slice(splitAt);
  }
  if(grade==="고3"&&term==="2학기")return [];
  const subjects={"고1":[["공통수학1"],["공통수학2"]],"고2":[["대수"],["미적분Ⅰ"]],"고3":[["확률과 통계","미적분Ⅱ"],[]]};
  const active=subjects[grade]?.[semester==="1"?0:1]||[];
  return toList(state.units).filter(unit=>active.some(subject=>unit.startsWith((subject==="확률과 통계"?"고2":grade)+" "+subject+" ")));
}

function renderStudentProgress(student) {
  const plans = toList(student.studyPlans);
  if (!plans.length) return "";
  return `<span class="study-progress-list">${plans.map(plan => {
    const material = plan.material;
    const units = curriculumUnits(plan.grade, plan.term);
    const latest = toList(state.records)
      .filter(record => !record.hidden && record.material === material && toList(record.studentIds).includes(student.id) && units.includes(record.unit))
      .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))[0];
    const unitIndex = latest ? units.indexOf(latest.unit) : -1;
    const percent = unitIndex < 0 ? 0 : Math.round(((unitIndex + 1) / units.length) * 100);
    return `<span class="study-progress"><span class="study-progress-head"><b>${escapeHtml(material)} · ${escapeHtml(plan.grade)} ${escapeHtml(plan.term)}</b><em>${latest?(unitIndex+1)+" / "+units.length+"단원":"단원 미입력"}</em></span>${latest?`<span class="study-progress-track"><i style="width:${percent}%"></i></span>`:""}<small>${latest ? escapeHtml(latest.unit.replace(/^\S+\s+/, "")) : ""}</small></span>`;
  }).join("")}</span>`;
}

function renderStudentDetail() {
  const student = toList(state.students).find(s => s.id === modal.studentId);
  if (!student) {
    return `<div class="stack"><div class="between"><h2 class="section-title">학생 정보</h2><button type="button" data-action="closeModal">닫기</button></div><div class="empty">학생을 찾을 수 없습니다.</div></div>`;
  }
  const schedules = toList(state.schedules)
    .filter(item => item.studentId === student.id)
    .sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || periodOptions().indexOf(a.period) - periodOptions().indexOf(b.period));
  const progress = renderStudentProgress(student);
  return `
    <div class="stack">
      <div class="between">
        <div>
          <h2 class="section-title">${escapeHtml(student.name)} ${!student.active ? `<span class="badge bad">숨김</span>` : ""}</h2>
          <div class="muted small">${escapeHtml(student.schoolYear || "학년 미입력")} · ${escapeHtml(student.schoolName || "학교 미입력")}</div>
        </div>
        <div class="toolbar">
          ${canAdmin()?`<button type="button" data-action="editStudent" data-id="${student.id}">정보 수정</button>`:''}
          <button type="button" data-action="closeModal">닫기</button>
        </div>
      </div>
      ${academy.detail(student.id)}
      ${canAdmin()?`      <section class="panel stack">
        <strong>기본 정보</strong>
        <div class="grid two">
          <div><span class="muted small">로그인 아이디</span><div>${escapeHtml(student.loginId || "-")}</div></div>
          <div><span class="muted small">생일 4자리</span><div>${escapeHtml(student.birthday4 || "-")}</div></div>
          <div><span class="muted small">학생 휴대폰</span><div>${student.studentPhone ? `<a href="tel:${escapeHtml(student.studentPhone.replace(/\D/g, ""))}">${escapeHtml(student.studentPhone)}</a>` : "-"}</div></div>
          <div><span class="muted small">연락처</span><div class="contact-lines">${contactLine(student.parentRelation, student.parentName, student.parentPhone)}${contactLine(student.parent2Relation, student.parent2Name, student.parent2Phone)}${student.parentPhone || student.parent2Phone ? "" : "-"}</div></div>
          <div><span class="muted small">최초 등록일</span><div>${escapeHtml(student.enrolledOn || "-")}</div></div>
          <div><span class="muted small">형제/자매 연결</span><div>${student.familyId ? escapeHtml(toList(state.students).filter(s => s.familyId === student.familyId && s.id !== student.id).map(s => s.name).join(", ") || "-") : "-"}</div></div>
        </div>
      </section>
` : ''}
      <section class="panel stack">
        <strong>시간표</strong>
        ${schedules.length ? schedules.map(item => `<div class="schedule-line"><span>${escapeHtml(item.day)} · ${periodTimeInline(item.period)}</span><span class="badge">${escapeHtml(item.lessonType)}</span><span class="muted small">${toList(item.teacherIds).map(teacherName).join(", ") || "담당 미배정"}</span></div>`).join("") : `<div class="empty">배정된 시간표가 없습니다.</div>`}
      </section>

      <section class="panel stack">
        <strong>교재 및 현재 진도</strong>
        ${progress || `<div class="empty">등록된 교재가 없습니다.</div>`}
      </section>
    </div>
  `;
}

function studentSearchText(student) {
  const teacherName = id => toList(state.teachers).find(t => t.id === id)?.name || "";
  const classes = toList(state.schedules).filter(s => s.studentId === student.id).map(s => {
    const period = toList(state.periods).find(p => p.name === s.period);
    return [s.day, `${s.day}${s.period}`, s.period, period?.startTime, period?.startTime?.replace(":", ""), s.lessonType, ...toList(s.teacherIds).map(teacherName)].filter(Boolean).join(" ");
  }).join(" ");
  const phones = [student.studentPhone, student.parentPhone, student.parent2Phone].filter(Boolean);
  return [student.name, student.loginId, student.schoolYear, student.schoolName, student.parentName, student.parent2Name,
    ...phones, ...phones.map(p => p.replace(/\D/g, "")), classes].filter(Boolean).join(" ").toLowerCase();
}

// 한 줄 검색: 띄어쓰기로 여러 조건을 함께 (예: "중2 배곧중", "월 4:30", "김선생 초5")
function adminFilteredStudents() {
  const tokens = adminStudentQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return toList(state.students).filter(student => {
    if (adminStudentStatus && (student.status || "재원") !== adminStudentStatus) return false;
    if (!tokens.length) return true;
    const text = studentSearchText(student);
    return tokens.every(token => text.includes(token));
  });
}

// 재원/휴원/퇴원 탭. 그만둔 학생이 쌓여도 평소 학생 표에는 안 보이도록
// 기본값은 재원이고(adminStudentStatus 초기값), 탭으로 눌러서 바꿉니다.
function renderAdminStudentStatusTabs() {
  const counts = STUDENT_STATUSES.reduce((acc, status) => {
    acc[status] = toList(state.students).filter(student => (student.status || "재원") === status).length;
    return acc;
  }, {});
  return `
    <div class="tabs">
      ${STUDENT_STATUSES.map(status => `<button class="${status === adminStudentStatus ? "selected" : ""}" data-action="filterAdminStudentStatusTab" data-status="${status}">${status} ${counts[status]}명</button>`).join("")}
    </div>
  `;
}

// 휴지통: 삭제 상태인 학생만 모아서 보여주고, 복구(재원으로) 또는 완전 삭제
// (계정까지 진짜로 지움)를 고를 수 있게 합니다.
function renderStudentTrash() {
  const deleted = toList(state.students).filter(s => s.status === DELETED_STATUS);
  if (!deleted.length) return "";
  return `
    <section class="panel stack">
      <div class="between">
        <strong>🗑️ 삭제한 학생 ${deleted.length}명 <span class="muted small">실수로 지웠다면 여기서 되살리세요</span></strong>
        <button type="button" data-action="toggleStudentTrash">${trashExpanded ? "접기 ▲" : "펼치기 ▼"}</button>
      </div>
      ${trashExpanded ? `
        <div class="muted small">학생을 삭제해도 기록은 지워지지 않습니다. 복구하면 학습기록·시간표·확인내역이 모두 그대로 돌아옵니다.</div>
        <div class="list">
          ${deleted.map(s => `
            <div class="between">
              <span>${escapeHtml(s.name)} <span class="muted small">${escapeHtml(s.loginId)}</span></span>
              <span class="toolbar">
                <button data-action="restoreStudent" data-id="${s.id}">복구</button>
                <button class="danger" data-action="deleteStudent" data-id="${s.id}">완전 삭제</button>
              </span>
            </div>
          `).join("")}
        </div>
      ` : ""}
    </section>
  `;
}

// 이름만 입력해서 한 번에 등록하는 빠른 등록. 시간표·교재·형제 연결 등
// 나머지 정보는 나중에 "수정"에서 채우면 됩니다. 다른 독수리수학
// 관리프로그램의 한 줄짜리 "학생 추가" 입력창을 참고했습니다.
function renderQuickStudentForm() {
  return `
    <form class="row" data-form="quickStudent">
      <input name="name" placeholder="빠른 등록: 이름만 입력" required style="flex:1;min-width:120px" />
      <select name="schoolYear">
        <option value="">학년(선택)</option>
        ${GRADES.map(g => `<option value="${g}">${g}</option>`).join("")}
      </select>
      <button class="blue" type="submit">빠른 등록</button>
    </form>
  `;
}

function renderAdminStudentFilters() {
  return `
    <div class="search-with-button student-one-search">
      <input data-action="searchAdminStudent" value="${escapeHtml(adminStudentQuery)}" placeholder="이름·학년·학교·반(요일·시간·선생님)·전화번호" />
      <button type="button" data-action="searchAdminStudentGo">검색</button>
    </div>
    <div class="muted small">띄어쓰기로 여러 조건 함께 검색: 예) 중2 배곧중 · 월 4:30 · 초5 김선생</div>
  `;
}

let studentPasswordReset = { running: false, done: 0, total: 0, failed: [], armed: false };

function renderStudentDirectory() {
  return `
        <div class="panel">
          <h2 class="section-title">학생정보</h2>
          <div class="muted small">신규 등록·초기화 비밀번호: 1234</div>
          <details ${studentPasswordReset.armed || studentPasswordReset.total ? "open" : ""}><summary>전체 학생 비밀번호 초기화</summary>
            <p class="muted small">삭제된 학생을 제외한 전체 학생 계정을 1234으로 초기화합니다. 현재 검색·학년 필터와 관계없이 적용됩니다.</p>
            <button data-action="resetAllStudentPasswords" ${studentPasswordReset.running ? "disabled" : ""}>${studentPasswordReset.armed ? `전체 ${toList(state.students).filter(s => s.status !== "삭제").length}명 초기화 실행` : "전체 학생 1234 초기화"}</button>
            ${studentPasswordReset.armed ? `<span class="muted small">실행하면 기존 비밀번호는 사용할 수 없습니다.</span><button data-action="cancelStudentPasswordReset">취소</button>` : ""}
            <p role="status">${studentPasswordReset.total ? `처리 ${studentPasswordReset.done}/${studentPasswordReset.total}명 · 실패 ${studentPasswordReset.failed.length}명${studentPasswordReset.running ? " · 진행 중 — 창을 닫지 마세요." : ""}` : ""}</p>
          </details>
          ${renderQuickStudentForm()}
          ${renderStudentTrash()}
          ${renderAdminStudentStatusTabs()}
          ${renderAdminStudentFilters()}
          <div class="muted small">${adminFilteredStudents().length}명 표시 중 (전체 ${toList(state.students).length}명)</div>
          <div class="table-wrap">
            <table class="student-directory-table">
              <thead><tr><th>이름</th><th>학년</th><th class="pc-only">아이디</th><th>연락처</th><th class="pc-only">학생 휴대폰</th><th class="pc-only">등록일</th><th class="pc-only"></th></tr></thead>
              <tbody>${adminFilteredStudents().map(s => `
                <tr>
                  <td><button type="button" class="link-button" data-action="viewStudent" data-id="${s.id}">${escapeHtml(s.name)}</button> ${s.status === "퇴원" ? `<span class="badge bad">퇴원</span>` : s.status === "휴원" ? `<span class="badge warn">휴원</span>` : ""}</td>
                  <td>${escapeHtml(s.schoolYear || "-")}</td>
                  <td class="pc-only">${escapeHtml(s.loginId)}</td>
                  <td>${contactLine(s.parentRelation, "", s.parentPhone)}${contactLine(s.parent2Relation, "", s.parent2Phone)}${s.parentPhone || s.parent2Phone ? "" : "-"}</td>
                  <td class="pc-only">${escapeHtml(s.studentPhone || "-")}</td>
                  <td class="pc-only">${escapeHtml(s.enrolledOn || "-")}</td>
                  <td class="student-directory-controls pc-only"><div class="student-directory-actions">
                    <button data-action="editStudent" data-id="${s.id}">수정</button>
                    <button data-action="resetPassword" data-id="${s.id}">1234 초기화</button>
                    <select aria-label="${escapeHtml(s.name)} 재원 상태" data-action="changeStudentStatus" data-id="${s.id}">
                      ${STUDENT_STATUSES.map(v => `<option value="${v}" ${v === (s.status || "재원") ? "selected" : ""}>${v}</option>`).join("")}
                    </select>
                    <button class="danger" data-action="softDeleteStudent" data-id="${s.id}">삭제</button>
                  </div></td>
                </tr>
              `).join("")}</tbody>
            </table>
          </div>
        </div>
  `;
}

function renderAdmin() {
  const visibleRecords = toList(state.records)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 30);
  return `
    <div class="grid">
      <section class="panel">
        <div class="between">
          <div>
            <h2 class="section-title">전체 관리</h2>
            <div class="muted small">관리자와 부원장은 모든 등록, 수정, 재원/휴원/퇴원 상태 변경 권한을 가집니다.</div>
          </div>
          <div class="toolbar">
            <button class="primary" data-action="openStudentForm">학생 등록</button>
            <button class="blue" data-action="openTeacherForm">강사 등록</button>
            <button data-action="openStudentExcelImport">엑셀로 학생 일괄 등록</button>
            <button data-action="openPeriodManager">교시/시간 관리</button>
            <button data-action="openScheduleForm">시간표 배정</button>
            <button data-action="openBulkMaterialForm">교재 일괄 설정</button>
            <button data-action="openAcademicEventForm">학사일정 등록</button>
            <button data-action="exportData">데이터 백업</button>
            <button data-action="importData">데이터 복원</button>
            <input class="visually-hidden" id="dataImportInput" type="file" accept="application/json" data-action="loadBackupFile" />
            <input class="visually-hidden" id="studentExcelInput" type="file" accept=".xlsx,.xls,.csv" data-action="loadStudentExcelFile" />
          </div>
        </div>
      </section>
      ${renderUnwrittenPanel()}
      ${renderDraftRecordsPanel()}
      ${renderParentCommentInbox()}
      ${renderCalendar()}
      <section class="grid two">
        ${renderStudentDirectory()}
        <div class="panel">
          <h2 class="section-title">강사</h2>
          <div class="table-wrap">
            <table>
              <thead><tr><th>이름</th><th>아이디</th><th>전화</th><th>권한</th><th></th></tr></thead>
              <tbody>${toList(state.teachers).map(t => `
                <tr>
                  <td>${escapeHtml(t.name)} ${!t.active ? `<span class="badge bad">숨김</span>` : ""}</td>
                  <td>${escapeHtml(t.loginId)}</td>
                  <td>${escapeHtml(t.phone || "-")}</td>
                  <td>${roleName(t.role)}</td>
                  <td class="toolbar">
                    <button data-action="editTeacher" data-id="${t.id}">수정</button>
                    <button data-action="resetPassword" data-id="${t.id}">1234 초기화</button>
                    <button data-action="toggleTeacher" data-id="${t.id}">${t.active ? "숨김" : "복구"}</button>
                  </td>
                </tr>
              `).join("")}</tbody>
            </table>
          </div>
        </div>
      </section>
      <section class="panel">
        <div class="between"><h2 class="section-title">학사일정</h2><span class="muted small">휴원·시험·특강·안내</span></div>
        ${renderAcademicEventList()}
      </section>
      <section class="panel">
        <div class="between">
          <h2 class="section-title">교시/시간</h2>
          <button data-action="openPeriodManager">관리 열기</button>
        </div>
        ${renderPeriodTable()}
      </section>
      <section class="panel">
        <h2 class="section-title">수업 기록 전체</h2>
        ${renderRecordList(visibleRecords, true, true)}
      </section>
    </div>
  `;
}

function roleName(role) {
  return { admin: "관리자", deputy: "부원장", teacher: "강사" }[role] || role;
}

function renderSiblingSwitcher() {
  const siblings = familySiblings();
  if (siblings.length < 2) return "";
  const activeId = currentStudentId();
  return `
    <section class="panel stack">
      <div class="muted small">한 계정에 연결된 형제/자매예요. 눌러서 서로의 알림장을 볼 수 있어요.</div>
      <div class="tabs">
        ${siblings.map(s => `<button class="${s.id === activeId ? "selected" : ""}" data-action="selectSiblingStudent" data-id="${s.id}">${escapeHtml(s.name)}${s.id === session.id ? " (본인)" : ""}</button>`).join("")}
      </div>
    </section>
  `;
}

function renderStudent() {
  const viewedId = currentStudentId();
  const records = toList(state.records)
    .filter(r => toList(r.studentIds).includes(viewedId) && !r.hidden)
    .sort((a, b) => b.lessonDate.localeCompare(a.lessonDate) || b.updatedAt.localeCompare(a.updatedAt));
  const dayRecords = records.filter(record => record.lessonDate === studentViewDate);
  return `
    <div class="grid">

      <section class="panel ac-reflection-entry"><div><h2 class="section-title">오늘의 수업 기록</h2><p>공부한 내용 · 숙제 · 오늘의 생각</p></div><button class="primary" data-route="academy_learning">작성하기</button></section>
      ${renderSiblingSwitcher()}
      ${renderCalendar({ studentId: viewedId, parentView: true })}
      <section class="panel stack">
        <div class="between">
          <h2 class="section-title">${familySiblings().length > 1 ? `${escapeHtml(studentName(viewedId))} 학습 알림장` : "내 학습 알림장"}</h2>
          <button data-action="goToday">오늘</button>
        </div>
        <div class="date-nav">
          <button class="date-arrow" data-action="moveStudentDate" data-days="-1">‹</button>
          <strong>${escapeHtml(formatKoreanDate(studentViewDate))}</strong>
          <button class="date-arrow" data-action="moveStudentDate" data-days="1">›</button>
        </div>
        ${renderStudentDailyNotices(dayRecords)}
        <div class="muted small">전체 기록 ${records.length}개 · 화살표로 날짜를 넘겨 이전 알림장을 볼 수 있어요.</div>
      </section>
    </div>
  `;
}

function renderStudentDailyNotices(records) {
  if (!records.length) return `<div class="empty">이 날의 학습기록이 없습니다.</div>`;
  return `<div class="list">${records.map(record => `
    <div class="stack">
      <div class="between">
        <strong>${isConfirmed(record, currentStudentId()) ? "확인한 알림장" : "확인이 필요한 알림장"}</strong>
        <span class="badge ${isConfirmed(record, currentStudentId()) ? "good" : "warn"}">${isConfirmed(record, currentStudentId()) ? "확인 완료" : "확인 전"}</span>
      </div>
      ${renderStudentRecordCard(record)}
      ${renderKeywordConfirm(record)}
      ${renderAssignmentConfirm(record)}
      ${renderCommentThread(record)}
    </div>
  `).join("")}</div>`;
}

// 학부모/학생이 학습기록마다 자유롭게 남기는 코멘트. 강사·원장 화면의
// "학부모 코멘트" 수신함과 같은 데이터를 씁니다.
function renderCommentThread(record) {
  const comments = toList(state.comments).filter(c => c.recordId === record.id && c.studentId === currentStudentId());
  return `
    <div class="comment-thread stack">
      ${comments.length ? comments.map(c => `
        <div class="comment-item">
          <strong>${c.authorRole === "student" ? "학부모" : escapeHtml(teacherName(c.authorId))}</strong>
          <span>${escapeHtml(c.content)}</span>
        </div>
      `).join("") : ""}
      <form class="comment-form row" data-form="addComment" data-record-id="${record.id}">
        <input name="content" placeholder="선생님께 남길 말씀을 적어주세요" required />
        <button class="primary" type="submit">보내기</button>
      </form>
    </div>
  `;
}

function renderAssignmentConfirm(record) {
  if (!String(record.assignment || "").trim()) return "";
  const confirmation = getConfirmation(record.id, currentStudentId());
  const confirmed = confirmation?.assignmentConfirmed === true;
  return `
    <div class="assignment-confirm">
      <button class="blue" data-action="confirmAssignment" data-id="${record.id}" ${confirmed ? "disabled" : ""}>${confirmed ? "과제 확인 완료" : "과제 확인하기"}</button>
    </div>
  `;
}

function renderKeywordConfirm(record) {
  const keywords = keywordList(record);
  if (!keywords.length) {
    const confirmed = isConfirmed(record, currentStudentId());
    return `<button class="primary" data-action="confirmRecord" data-id="${record.id}" ${confirmed ? "disabled" : ""}>${confirmed ? "확인 완료" : "확인 완료하기"}</button>`;
  }
  const confirmation = getConfirmation(record.id, currentStudentId());
  const checked = toList(confirmation?.keywords);
  const confirmed = isConfirmed(record, currentStudentId());
  const allChecked = keywords.every(keyword => checked.includes(keyword));
  return `
    <div class="stack">
      <div class="muted small">오늘의 리마인드 키워드를 한번씩 떠올려보고 눌러주세요.</div>
      <div class="keyword-grid">
        ${keywords.map(keyword => `<button class="${checked.includes(keyword) ? "selected" : ""}" data-action="toggleKeyword" data-id="${record.id}" data-keyword="${escapeHtml(keyword)}" ${confirmed ? "disabled" : ""}>${escapeHtml(keyword)}</button>`).join("")}
      </div>
      <button class="primary" data-action="confirmRecord" data-id="${record.id}" ${allChecked && !confirmed ? "" : "disabled"}>${confirmed ? "확인 완료" : "리마인드 완료"}</button>
    </div>
  `;
}

function renderRecordList(records, editable, adminMode = false) {
  if (!records.length) return `<div class="empty">아직 기록이 없습니다.</div>`;
  return `<div class="list">${records.map(r => renderRecordCard(r, editable, adminMode)).join("")}</div>`;
}

function renderRecordCard(record, editable, adminMode = false) {
  const testDisplay = formatTest(record.testName, record.testScore);
  const recordStudentIds = toList(record.studentIds);
  const students = recordStudentIds.map(studentName).join(", ");
  const author = teacherName(record.createdBy);
  const updater = record.updatedBy && record.updatedBy !== record.createdBy ? ` · 수정: ${teacherName(record.updatedBy)}` : "";
  const confirmCount = recordStudentIds.filter(sid => isConfirmed(record, sid)).length;
  return `
    <article class="record-item ${record.hidden ? "hidden" : ""}">
      <div class="record-head">
        <div>
          <strong>${escapeHtml(record.lessonDate)} · ${periodTimeInline(record.period)} · ${escapeHtml(record.lessonType)}</strong>
          <div class="muted small">${escapeHtml(students)}</div>
        </div>
        <div class="row">
          <span class="badge">${escapeHtml(record.attendance)}</span>
          <span class="badge ${homeworkClass(record.homework)}">${escapeHtml(record.homework)}</span>
          ${record.isDraft ? `<span class="badge warn">초안(미발행)</span>` : ""}
          ${record.hidden ? `<span class="badge bad">숨김</span>` : ""}
        </div>
      </div>
      <div class="record-body">
        ${(record.material || record.unit) ? `<div><b>진도</b> ${escapeHtml([record.material, record.unit].filter(Boolean).join(" · "))}</div>` : ""}
        ${record.content ? `<div><b>수업 내용</b> ${escapeHtml(record.content)}</div>` : ""}
        ${record.assignment ? `<div><b>오늘의 과제</b> ${escapeHtml(record.assignment)}</div>` : ""}
        ${record.focus ? `<div><b>수업집중도</b> ${escapeHtml(record.focus)}</div>` : ""}
        ${record.parentMessage ? `<div><b>학부모님께</b> ${escapeHtml(record.parentMessage)}</div>` : ""}
        ${record.studentMessage ? `<div><b>학생에게</b> ${escapeHtml(record.studentMessage)}</div>` : ""}
        ${testDisplay ? `<div><b>테스트</b> ${escapeHtml(testDisplay)}</div>` : ""}
        ${record.nextPlan ? `<div><b>다음 계획</b> ${escapeHtml(record.nextPlan)}</div>` : ""}
        <div class="muted small">작성자: ${escapeHtml(author)}${escapeHtml(updater)} · 확인 ${confirmCount}/${recordStudentIds.length}</div>
      </div>
      ${editable ? `
        <div class="form-actions">
          <button data-action="editRecord" data-id="${record.id}">수정</button>
          ${adminMode ? `<button class="${record.hidden ? "" : "danger"}" data-action="toggleRecordHidden" data-id="${record.id}">${record.hidden ? "복구" : "숨김"}</button>` : ""}
          ${adminMode && record.isDraft ? `<button class="primary" data-action="publishRecord" data-id="${record.id}">발행</button>` : ""}
        </div>
      ` : ""}
    </article>
  `;
}

function renderStudentRecordList(records) {
  if (!records.length) return `<div class="empty">이 날의 학습기록이 없습니다.</div>`;
  return `<div class="list">${records.map(renderStudentRecordCard).join("")}</div>`;
}

function renderStudentRecordCard(record) {
  const testDisplay = formatTest(record.testName, record.testScore);
  const author = teacherName(record.createdBy);
  const updater = record.updatedBy && record.updatedBy !== record.createdBy ? ` · 수정: ${teacherName(record.updatedBy)}` : "";
  const learningProcess = [record.material, record.unit].filter(Boolean).join(" · ");
  const percent = homeworkPercent(record.homework);
  return `
    <article class="record-item student-notice">
      <div class="record-head">
        <div>
          <strong>${escapeHtml(record.lessonDate)}</strong>
          <div class="muted small">작성자: ${escapeHtml(author)}${escapeHtml(updater)}</div>
        </div>
      </div>
      <div class="notice-rows">
        <div><b>출석정보</b><span>${escapeHtml(record.attendance || "-")}</span></div>
        <div><b>과제수행도</b><span>${renderHomeworkMeter(percent)}</span></div>
        ${record.focus ? `<div><b>수업집중도</b><span>${escapeHtml(record.focus)}</span></div>` : ""}
        <div><b>학습과정</b><span>${escapeHtml(learningProcess || "-")}</span></div>
        <div><b>수업내용</b><span>${escapeHtml(record.content || "-")}</span></div>
        <div><b>오늘의과제</b><span>${escapeHtml(record.assignment || "-")}</span></div>
        ${record.parentMessage ? `<div><b>학부모님께</b><span>${escapeHtml(record.parentMessage)}</span></div>` : ""}
        ${record.studentMessage ? `<div><b>학생에게</b><span>${escapeHtml(record.studentMessage)}</span></div>` : ""}
        ${testDisplay ? `<div><b>테스트</b><span>${escapeHtml(testDisplay)}</span></div>` : ""}
      </div>
    </article>
  `;
}

function homeworkClass(value) {
  const percent = homeworkPercent(value);
  if (percent >= 100) return "good";
  if (percent <= 25) return "bad";
  return "warn";
}

function homeworkPercent(value = "완벽") {
  return { "완벽": 100, "잘함": 75, "보통": 50, "부족": 25, "미완료": 0 }[normalizeHomework(value)] ?? 100;
}

function renderHomeworkMeter(percent) {
  return `
    <span class="homework-meter" style="--progress:${percent}%">
      <span class="homework-track"><span class="homework-fill"></span><span class="homework-marker"></span></span>
      <span class="homework-scale"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></span>
      <strong>${percent}%</strong>
    </span>
  `;
}

function isConfirmed(record, studentId) {
  return toList(state.confirmations).some(c => c.recordId === record.id && c.studentId === studentId && c.version === record.version);
}

function getConfirmation(recordId, studentId) {
  return toList(state.confirmations).find(c => c.recordId === recordId && c.studentId === studentId);
}

function renderModal() {
  const renderers = {
    bulkRecord: () => renderRecordForm("bulk"),
    quickRecord: () => renderQuickRecordModal(),
    aiAssist: () => renderAiAssistModal(),
    editRecord: () => renderRecordForm("edit", toList(state.records).find(r => r.id === modal.recordId)),
    studentForm: () => renderStudentForm(),
    editStudentForm: () => renderStudentForm(toList(state.students).find(s => s.id === modal.studentId)),
    teacherForm: () => renderTeacherForm(),
    editTeacherForm: () => renderTeacherForm(toList(state.teachers).find(t => t.id === modal.teacherId)),
    editScheduleForm: () => renderEditScheduleForm(toList(state.schedules).find(s => s.id === modal.scheduleId)),
    periodManager: () => renderPeriodManager(),
    periodForm: () => renderPeriodForm(),
    editPeriodForm: () => renderPeriodForm(false, toList(state.periods).find(p => p.id === modal.periodId)),
    scheduleForm: () => renderScheduleForm(),
    bulkMaterialForm: () => renderBulkMaterialForm(),
    studentImport: () => renderStudentImportModal(),
    academicEventForm: () => renderAcademicEventForm(),
    noticeForm: () => renderNoticeForm(),
    calendarDay: () => renderCalendarDay(),
    studentDetail: () => renderStudentDetail()
  };
  const content = renderers[modal.type]?.() || "";
  return `
    <div class="modal-backdrop">
      <section class="modal ${["bulkRecord", "editRecord"].includes(modal.type) ? "record-modal" : ""}">
        ${content}
      </section>
    </div>
  `;
}

function renderRecordForm(mode, record = {}) {
  const studentIds = mode === "edit" ? toList(record.studentIds) : Array.from(selectedStudents);
  // 같은 학생들을 같은 날짜·교시로 다시 선택했을 때(예: 출석/과제만 먼저 체크해두고
  // 나중에 수업 내용을 이어서 쓰려고 다시 들어온 경우), 새 빈 양식이 아니라 이미
  // 저장된 기록을 불러와 이어서 쓸 수 있게 합니다. 안 그러면 이미 입력한 내용이
  // 안 보여서 "내용이 사라졌다"고 오해하게 되고, 저장 시 중복 기록도 쌓입니다.
  const existingByStudent = new Map();
  if (mode !== "edit") {
    const lessonDate = record.lessonDate || modal?.lessonDate || todayIso();
    const period = record.period || selectedPeriod;
    toList(state.records)
      .filter(r => !r.hidden && r.lessonDate === lessonDate && r.period === period && toList(r.studentIds).some(id => studentIds.includes(id)))
      .forEach(r => toList(r.studentIds).forEach(id => { if (studentIds.includes(id)) existingByStudent.set(id, r); }));
  }
  const resuming = existingByStudent.size > 0;
  if (resuming) {
    const existingRecords = [...existingByStudent.values()];
    const sample = existingRecords[0];
    // 항목(수업 내용/과제/출석 등)별로 학생들이 이미 저장해둔 값 중 가장 많이
    // 겹치는 값을 공통 기본값으로 씁니다(그냥 첫 번째 학생 값을 쓰면, 그 학생만
    // 유독 다르게 개별 기록해둔 경우 그 소수 값이 공통값으로 잘못 뽑힙니다).
    // 이렇게 하면 아래 renderIndividualRecordFields에서 "이 공통값과 실제로
    // 다른 학생만" 개별 수정된 것으로 표시하고, 나머지는 공통 필드를 고칠 때
    // 계속 함께 업데이트됩니다.
    const pick = (field) => modeValue(existingRecords.map(r => r[field]));
    record = {
      lessonDate: sample.lessonDate, period: sample.period, lessonType: sample.lessonType,
      attendance: pick("attendance"), homework: pick("homework"), focus: pick("focus"),
      material: pick("material"), unit: pick("unit"),
      content: pick("content"), assignment: pick("assignment"),
      parentMessage: pick("parentMessage"), studentMessage: pick("studentMessage"),
      keywords: pick("keywords"), testName: pick("testName"), nextPlan: pick("nextPlan")
    };
  }
  const selectedStudentData = studentIds.map(studentId => toList(state.students).find(student => student.id === studentId)).filter(Boolean);
  const selectedPlans = selectedStudentData.flatMap(student => toList(student.studyPlans));
  const currentMaterials = selectedPlans.map(plan => plan.material).filter(Boolean);
  const defaultMaterial = record.material || (new Set(currentMaterials).size === 1 ? currentMaterials[0] : "");
  // 같은 교재를 학년·학기만 다르게 여러 번 배정한 학생이 있을 수 있어서, 교재
  // 이름만으로 옵션을 합치면 안 됩니다(어느 학기 걸 고르는지 구분이 안 되니까).
  // 교재+학년+학기 조합별로 별도 옵션을 만들고, 라벨에 학년·학기를 붙여 구분합니다.
  const materialPlanOptions = selectedPlans.length
    ? [...new Map(selectedPlans.filter(plan => plan.material).map(plan => [`${plan.material}|${plan.grade}|${plan.term}`, plan])).values()]
    : toList(state.materials).map(material => ({ material, grade: "", term: "" }));
  const matchingPlans = defaultMaterial ? selectedPlans.filter(plan => plan.material === defaultMaterial) : selectedPlans;
  const curriculumKeys = [...new Set(matchingPlans.map(plan => `${plan.grade}|${plan.term}`))];
  const [recordGrade = "", recordTerm = ""] = curriculumKeys.length === 1 ? curriculumKeys[0].split("|") : [];
  const filteredUnits = curriculumUnits(recordGrade, recordTerm);
  const unitOptions = filteredUnits.length ? filteredUnits : toList(state.units);
  return `
    <form class="stack desktop-record-form" data-form="record" data-mode="${mode}">
      <div class="between">
        <h2 class="section-title">${mode === "edit" ? "기록 수정" : "일괄 학습기록"}</h2>
        <button type="button" data-action="closeModal">닫기</button>
      </div>
      <div class="badge">${studentIds.map(studentName).join(", ") || "선택 학생 없음"}</div>
      <div class="grid two">
        <label>수업일 <input name="lessonDate" type="date" value="${record.lessonDate || modal?.lessonDate || todayIso()}" required /></label>
        <label>수업 구분 <select name="lessonType">${LESSON_TYPES.map(v => `<option ${v === normalizeLessonType(record.lessonType || "정규") ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      </div>
      <input type="hidden" name="period" value="${escapeHtml(record.period || selectedPeriod)}" />
      ${mode !== "edit" && resuming ? `<div class="common-record-note"><strong>이미 저장된 기록을 불러왔어요</strong><span>${existingByStudent.size}명은 이 날짜·교시에 이미 기록이 있어 기존 내용을 불러왔습니다. 지금 저장하면 새로 추가되지 않고 기존 기록이 업데이트됩니다.</span></div>` : ""}
      ${mode !== "edit" && !resuming && studentIds.length > 1 ? `<div class="common-record-note"><strong>선택한 ${studentIds.length}명에게 공통으로 적용</strong><span>진도·수업 내용·과제를 한 번만 입력하세요. 학생별로 다른 내용만 아래에서 수정할 수 있습니다.</span></div>` : ""}
      <div class="grid two">
        <label>출석 <select name="attendance" data-common-field="attendance">${ATTENDANCE.map(v => `<option ${v === normalizeAttendance(record.attendance || "정시출석") ? "selected" : ""}>${v}</option>`).join("")}</select></label>
        <label>과제수행도 <select name="homework" data-common-field="homework">${HOMEWORK.map(v => `<option ${v === normalizeHomework(record.homework || "완벽") ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      </div>
      <label>수업집중도 <select name="focus" data-common-field="focus"><option value="">선택 안 함</option>${FOCUS_LEVELS.map(v => `<option ${v === record.focus ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <div class="grid two">
        <label>교재명 <select name="material" data-action="selectRecordMaterial">
          <option value="">선택 안 함</option>
          ${materialPlanOptions.map(plan => `<option value="${escapeHtml(plan.material)}" data-grade="${escapeHtml(plan.grade || "")}" data-term="${escapeHtml(plan.term || "")}" ${plan.material === defaultMaterial && matchingPlans.length <= 1 ? "selected" : ""}>${escapeHtml(plan.material)}${plan.grade ? ` · ${escapeHtml(plan.grade)} ${escapeHtml(plan.term)}` : ""}</option>`).join("")}
        </select></label>
        <label>교재 직접입력 <input name="materialCustom" value="" placeholder="목록에 없으면 입력" /></label>
      </div>
      <label>단원명 <select name="unit" data-record-unit><option value="">선택 안 함</option>${unitOptions.map(v => `<option value="${escapeHtml(v)}" ${v === record.unit ? "selected" : ""}>${escapeHtml(v.replace(/^\S+\s+/, ""))}</option>`).join("")}</select></label>
      <div class="muted small">${recordGrade ? `${escapeHtml(recordGrade)} · ${escapeHtml(recordTerm)} 단원만 표시됩니다.` : "선택 학생의 학년·학기가 같으면 해당 단원만 표시됩니다."}</div>
      <label>수업 내용 <textarea name="content" data-common-field="content" placeholder="오늘 진행한 내용을 짧게 입력">${escapeHtml(record.content || "")}</textarea></label>
      <label>오늘의 과제 <textarea name="assignment" data-common-field="assignment" placeholder="예: p.28~31 대표유형, 오답노트 3문항">${escapeHtml(record.assignment || "")}</textarea></label>
      <label>학부모님께 드리는 글 <span class="muted small">선택사항 · 짧게 쓰거나 비워두어도 됩니다</span><textarea name="parentMessage" data-common-field="parentMessage" placeholder="특별히 전달할 말이 있을 때만 간단히 입력">${escapeHtml(record.parentMessage || "")}</textarea></label>
      <label>학생에게 보내는 글 <textarea name="studentMessage" data-common-field="studentMessage" placeholder="학생에게 직접 남길 응원이나 안내">${escapeHtml(record.studentMessage || "")}</textarea></label>
      ${renderAiPromptTool(record)}
      <label>리마인드 키워드 <input name="keywords" data-common-field="keywords" value="${escapeHtml(record.keywords || "")}" placeholder="예: 기울기, 일차식, 동류항" /></label>
      <label>테스트 <input name="testName" data-common-field="testName" value="${escapeHtml([record.testName, record.testScore].filter(Boolean).join(" "))}" placeholder="예: 단원평가 85점" /></label>
      <input type="hidden" name="testScore" value="" />
      <label>다음 수업 계획 <input name="nextPlan" data-common-field="nextPlan" value="${escapeHtml(record.nextPlan || "")}" /></label>
      ${mode !== "edit" && studentIds.length > 1 ? renderIndividualRecordFields(studentIds, record, existingByStudent) : ""}
      <datalist id="materials">${toList(state.materials).map(v => `<option value="${escapeHtml(v)}"></option>`).join("")}</datalist>
      <datalist id="units">${toList(state.units).map(v => `<option value="${escapeHtml(v)}"></option>`).join("")}</datalist>
      ${!canAdmin() ? `<div class="muted small">저장하면 임시저장(초안) 상태가 되고, 원장님/부원장님이 발행해야 학부모님께 보입니다.</div>` : ""}
      <div class="form-actions">
        <button type="button" data-action="closeModal">취소</button>
        <button class="primary" type="submit">저장</button>
      </div>
    </form>
  `;
}

function renderAiPromptTool(record = {}) {
  return `
    <details class="ai-prompt-panel">
      <summary>AI 문장 다듬기</summary>
      <div class="stack">
        <div class="muted small">아래 글을 작성한 뒤 원하는 항목을 누르면 자동 프롬프트와 수정안을 확인할 수 있습니다.</div>
        <div class="toolbar">
          <button type="button" data-action="buildAiPrompt" data-ai-kind="content">수업내용 점검</button>
          <button type="button" data-action="buildAiPrompt" data-ai-kind="assignment">오늘의 과제 점검</button>
          <button type="button" data-action="buildAiPrompt" data-ai-kind="parentMessage">학부모님께 드리는 글 점검</button>
          <button type="button" data-action="buildAiPrompt" data-ai-kind="studentMessage">학생에게 보내는 글 점검</button>
        </div>
        <label>자동 프롬프트
          <textarea data-ai-prompt-output readonly>${escapeHtml(aiPromptText("content", ""))}</textarea>
        </label>
        <label>AI 수정안 확인
          <textarea data-ai-preview-output placeholder="점검 버튼을 누르면 수정안이 여기에 표시됩니다."></textarea>
        </label>
        <input type="hidden" data-ai-target value="content" />
        <div class="form-actions">
          <button type="button" data-action="applyAiSuggestion">수정안 적용</button>
        </div>
      </div>
    </details>
  `;
}

function renderIndividualRecordFields(studentIds, record = {}, existingByStudent = new Map()) {
  return `
    <section class="panel stack">
      <div>
        <strong>학생별 개별 수정</strong>
        <div class="muted small">위의 공통 진도와 과제가 기본으로 들어갑니다. 내용이 다른 학생만 열어서 수정하세요.</div>
      </div>
      ${studentIds.map(studentId => {
        // 이미 이 학생 몫으로 저장된 기록이 있으면(위 renderRecordForm의 이어쓰기
        // 로직) 공통값이 아니라 그 학생 본인의 값을 기본으로 보여줍니다. 다만 "개별
        // 수정"으로 취급해서 공통 필드와 연동을 끊는 건 실제로 공통값과 다른
        // 항목뿐입니다 — 값이 같은 항목은 계속 공통 필드를 고치면 같이 업데이트되어야
        // 하니까요(예: 개별로 과제수행도만 바꾼 학생은, 수업 내용은 계속 공통 필드를
        // 따라가야 함).
        const own = existingByStudent.get(studentId) || record;
        const isDirty = (field) => existingByStudent.has(studentId) && String(own[field] ?? "") !== String(record[field] ?? "");
        const dirtyAttr = (field) => isDirty(field) ? ` data-dirty="true"` : "";
        const anyDirty = ["attendance", "homework", "focus", "content", "assignment", "parentMessage", "studentMessage", "keywords", "testName", "nextPlan"].some(isDirty);
        return `
        <details class="student-detail"${anyDirty ? " open" : ""}>
          <summary>${escapeHtml(studentName(studentId))}${anyDirty ? ` <span class="badge warn">개별 기록 있음</span>` : ""}</summary>
          <div class="stack">
            <div class="grid three">
              <label>출석 <select name="attendance_${studentId}" data-individual-field="attendance" data-student-id="${studentId}"${dirtyAttr("attendance")}>${ATTENDANCE.map(v => `<option ${v === normalizeAttendance(own.attendance || "정시출석") ? "selected" : ""}>${v}</option>`).join("")}</select></label>
              <label>과제수행도 <select name="homework_${studentId}" data-individual-field="homework" data-student-id="${studentId}"${dirtyAttr("homework")}>${HOMEWORK.map(v => `<option ${v === normalizeHomework(own.homework || "완벽") ? "selected" : ""}>${v}</option>`).join("")}</select></label>
              <label>수업집중도 <select name="focus_${studentId}" data-individual-field="focus" data-student-id="${studentId}"${dirtyAttr("focus")}><option value="">선택 안 함</option>${FOCUS_LEVELS.map(v => `<option ${v === own.focus ? "selected" : ""}>${v}</option>`).join("")}</select></label>
            </div>
            <label>수업 내용 <textarea name="content_${studentId}" data-individual-field="content" data-student-id="${studentId}"${dirtyAttr("content")}>${escapeHtml(own.content || "")}</textarea></label>
            <label>오늘의 과제 <textarea name="assignment_${studentId}" data-individual-field="assignment" data-student-id="${studentId}"${dirtyAttr("assignment")}>${escapeHtml(own.assignment || "")}</textarea></label>
            <label>학부모님께 드리는 글 <textarea name="parentMessage_${studentId}" data-individual-field="parentMessage" data-student-id="${studentId}"${dirtyAttr("parentMessage")}>${escapeHtml(own.parentMessage || "")}</textarea></label>
            <label>학생에게 보내는 글 <textarea name="studentMessage_${studentId}" data-individual-field="studentMessage" data-student-id="${studentId}"${dirtyAttr("studentMessage")}>${escapeHtml(own.studentMessage || "")}</textarea></label>
            <label>리마인드 키워드 <input name="keywords_${studentId}" data-individual-field="keywords" data-student-id="${studentId}"${dirtyAttr("keywords")} value="${escapeHtml(own.keywords || "")}" /></label>
            <label>테스트 <input name="testName_${studentId}" data-individual-field="testName" data-student-id="${studentId}"${dirtyAttr("testName")} value="${escapeHtml([own.testName, own.testScore].filter(Boolean).join(" "))}" /></label>
            <label>다음 수업 계획 <input name="nextPlan_${studentId}" data-individual-field="nextPlan" data-student-id="${studentId}"${dirtyAttr("nextPlan")} value="${escapeHtml(own.nextPlan || "")}" /></label>
          </div>
        </details>
      `;
      }).join("")}
    </section>
  `;
}

function renderQuickRecordModal() {
  const query = modal.query || "";
  const lessonDate = modal.lessonDate || todayIso();
  const found = toList(state.students).filter(s => s.active && (`${s.name} ${s.loginId} ${s.parentPhone} ${s.parent2Phone} ${s.studentPhone}`).includes(query)).slice(0, 12);
  return `
    <div class="stack">
      <div class="between">
        <h2 class="section-title">학생 검색 작성</h2>
        <button data-action="closeModal">닫기</button>
      </div>
      <div class="between">
        <div class="muted small">학생을 여러 명 눌러 선택한 뒤 함께 기록할 수 있어요.</div>
        <span class="badge">${selectedStudents.size}명 선택됨</span>
      </div>
      <label>수업 날짜 <input type="date" data-action="selectQuickRecordDate" value="${lessonDate}" max="${todayIso()}" /></label>
      <input data-action="searchStudent" value="${escapeHtml(query)}" placeholder="학생 이름, 아이디, 전화번호로 검색" autofocus />
      <div class="student-picker">
        ${found.map(s => `<button class="student-button ${selectedStudents.has(s.id) ? "selected" : ""}" data-action="pickQuickStudent" data-id="${s.id}">${escapeHtml(s.name)}<span>${escapeHtml(s.loginId)}</span></button>`).join("")}
      </div>
      <div class="form-actions">
        <button data-action="clearQuickSelection" ${selectedStudents.size ? "" : "disabled"}>선택 해제</button>
        <button class="primary" data-action="openQuickSelectedRecord" ${selectedStudents.size ? "" : "disabled"}>선택 학생 ${selectedStudents.size}명 기록 작성</button>
      </div>
    </div>
  `;
}

function renderAiAssistModal() {
  return `
    <div class="stack">
      <div class="between">
        <h2 class="section-title">AI 문장 다듬기</h2>
        <button type="button" data-action="closeModal">닫기</button>
      </div>
      <div class="empty">
        실제 AI 연결은 배포 후 서버/API 연결 단계에서 붙입니다.<br />
        흐름은 원문 작성 → AI 다듬기 → 미리보기 → 적용 또는 원문 유지로 진행할 예정입니다.
      </div>
      <label>다시 요청할 내용
        <textarea placeholder="예: 더 짧게, 학부모용으로 부드럽게, 과제 부분 강조"></textarea>
      </label>
      <div class="form-actions">
        <button type="button" data-action="closeModal">원문 유지</button>
        <button type="button" class="primary" data-action="closeModal">확인</button>
      </div>
    </div>
  `;
}

// 학생 한 명이 같은 교재를 학년/학기만 다르게 여러 번 배정받을 수 있어야 하고
// (예: 겨울방학 때 배웠던 쎈을 다음 학기에 다시), 교재를 5권 넘게 쓰는 학생도
// 있어서 개수 제한도 없어야 합니다. 그래서 "교재 하나당 체크박스 한 줄"이 아니라
// 자유롭게 추가·삭제하는 행 목록으로 만들었습니다. 행을 추가/삭제할 때는 전체
// 폼을 다시 그리면 다른 칸에 입력하던 내용이 날아가버리니(render()는 매번
// innerHTML을 통째로 새로 씀), DOM을 직접 조작합니다 — handleNonRenderingAction의
// addMaterialPlanRow/removeMaterialPlanRow 참고.
let materialRowSeq = 0;
function materialPlanRowHtml(plan = {}, index) {
  const grade = plan.grade || "";
  const term = plan.term || "1학기";
  return `<div class="material-plan-row" data-material-row>
    <input list="materialOptions" name="material_${index}" placeholder="교재명 (목록에서 선택 또는 직접 입력)" value="${escapeHtml(plan.material || "")}" />
    <select name="materialGrade_${index}" aria-label="교재 학년"><option value="">학년</option>${GRADES.map(g => `<option ${g === grade ? "selected" : ""}>${g}</option>`).join("")}</select>
    <select name="materialTerm_${index}" aria-label="교재 학기">${TERMS.map(t => `<option ${t === term ? "selected" : ""}>${t}</option>`).join("")}</select>
    <button type="button" class="danger" data-action="removeMaterialPlanRow">삭제</button>
  </div>`;
}

// 담당 선생님을 여러 명 배정할 수 있어야 하는데, 기존 <select multiple>은
// Cmd/Ctrl을 누른 채 클릭해야 여러 명이 선택되는 걸 모르면 한 명만 골라지는
// 것처럼 보여서 헷갈립니다. 그래서 학생 선택 버튼과 같은 방식(클릭해서 토글)
// 으로 바꿨습니다. 버튼 목록 바로 다음에 숨김 input(JSON 배열)을 형제로 두고,
// toggleFormTeacher 액션이 그 형제 input을 직접 찾아 갱신합니다.
function teacherPickerHtml(selectedIds, teachers) {
  return `<div class="student-picker" data-teacher-picker>${teachers.map(t => `<button type="button" class="student-button ${selectedIds.includes(t.id) ? "selected" : ""}" data-action="toggleFormTeacher" data-id="${t.id}">${escapeHtml(t.name)}</button>`).join("")}</div><input type="hidden" name="teacherIds" value="${escapeHtml(JSON.stringify(selectedIds))}" />`;
}

// 형제/자매로 묶을 다른 학생을 고르는 검색형 피커. 시간표 배정/교재 일괄 설정과
// 같은 modal.pickerQuery/pickerGrade/pickerSchool을 그대로 재사용합니다(학생 등록/
// 수정 폼이 열려 있는 동안은 다른 모달이 동시에 열릴 일이 없어서 안전합니다).
function siblingPickerHtml(excludeStudentId) {
  const selectedIds = toList(modal.siblingIds);
  const candidates = toList(state.students).filter(s => s.active && s.id !== excludeStudentId);
  const pickerStudents = studentPickerList(candidates);
  return `
    <section class="panel stack">
      <div><strong>형제/자매 계정 연결</strong><div class="muted small">체크하면 하나의 로그인 아이디로도 형제/자매의 알림장을 함께 볼 수 있어요.</div></div>
      ${renderStudentPickerFilters(candidates)}
      <div class="muted small">${pickerStudents.length}명 표시 중 (전체 ${candidates.length}명)</div>
      <div class="student-picker">
        ${pickerStudents.map(s => `<button type="button" class="student-button ${selectedIds.includes(s.id) ? "selected" : ""}" data-action="toggleFormSibling" data-id="${s.id}">${escapeHtml(s.name)}<span>${escapeHtml(s.schoolYear || s.loginId)}</span></button>`).join("")}
      </div>
      <input type="hidden" name="siblingIds" value="${escapeHtml(JSON.stringify(selectedIds))}" />
    </section>
  `;
}

function renderStudentForm(student = null) {
  const slots = student ? toList(state.schedules).filter(item => item.studentId === student.id).map(item => ({ day: item.day, period: item.period })) : toList(modal.scheduleSlots);
  const existingSchedules = student ? toList(state.schedules).filter(item => item.studentId === student.id) : [];
  const teacherIds = [...new Set(existingSchedules.flatMap(item => toList(item.teacherIds)))];
  const studyPlans = student ? toList(student.studyPlans) : [];
  materialRowSeq = Math.max(studyPlans.length, 1);
  return `
    <form class="stack" data-form="${student ? "studentEdit" : "student"}">
      <div class="between"><h2 class="section-title">${student ? "학생 수정" : "학생 등록"}</h2><button type="button" data-action="closeModal">닫기</button></div>
      ${student ? `<input type="hidden" name="id" value="${student.id}" />` : ""}
      <div class="grid two">
        <label>이름 <input name="name" value="${escapeHtml(student?.name || "")}" required /></label>
        <label>생일 4자리 <span class="muted small">모르면 비워두세요</span><input name="birthday4" maxlength="4" placeholder="0315" value="${escapeHtml(student?.birthday4 || "")}" /></label>
      </div>
      <label>학년
        <div class="grade-grid">
          ${GRADES.map(grade => `<button type="button" class="${student?.schoolYear === grade ? "selected" : ""}" data-action="pickGrade" data-grade="${grade}">${grade}</button>`).join("")}
        </div>
        <input type="hidden" name="schoolYear" value="${escapeHtml(student?.schoolYear || "")}" />
      </label>
      <label>학교명 <input name="schoolName" placeholder="예: 독수리초등학교" value="${escapeHtml(student?.schoolName || "")}" /></label>
      <div class="grid two">
        <label>학생 휴대폰 <span class="muted small">선택사항</span><input name="studentPhone" data-phone inputmode="numeric" maxlength="13" placeholder="010-0000-0000" value="${escapeHtml(student?.studentPhone || "")}" /></label>
        <label>최초 등록일 <span class="muted small">선택사항</span><input name="enrolledOn" type="date" value="${escapeHtml(student?.enrolledOn || "")}" /></label>
      </div>
      ${contactFields(1, student?.parentRelation, student?.parentName, student?.parentPhone)}
      ${contactFields(2, student?.parent2Relation, student?.parent2Name, student?.parent2Phone)}
      <datalist id="contactRelations"><option value="모"></option><option value="부"></option><option value="할머니"></option><option value="할아버지"></option><option value="누나"></option><option value="형"></option><option value="언니"></option><option value="기타"></option></datalist>
      ${siblingPickerHtml(student?.id || "")}
      <label>로그인 아이디 <input name="loginId" value="${escapeHtml(student?.loginId || "")}" placeholder="비워두면 이름으로 생성 · 지정 동명이인은 학년 숫자 추가" /></label>
      <label>비밀번호${student ? " (변경 시에만 입력)" : ""} <input name="password" type="password" minlength="4" autocomplete="new-password" placeholder="${student ? "비워두면 비밀번호를 바꾸지 않음" : "비워두면 1234로 자동 생성"}" /></label>
      <section class="panel stack curriculum-setup">
        <div><strong>학습 교재와 교육과정</strong><div class="muted small">교재마다 실제로 공부하는 학년과 학기를 따로 지정합니다. 같은 교재를 학기만 다르게 여러 번 추가할 수 있고, 개수 제한도 없습니다.</div></div>
        <datalist id="materialOptions">${toList(state.materials).map(m => `<option value="${escapeHtml(m)}"></option>`).join("")}</datalist>
        <div class="material-plan-list" data-material-plan-list>${studyPlans.length
          ? studyPlans.map((plan, index) => materialPlanRowHtml(plan, index)).join("")
          : materialPlanRowHtml({ grade: student?.schoolYear || "" }, 0)}</div>
        <button type="button" data-action="addMaterialPlanRow">+ 교재 추가</button>
        <div class="muted small">예: 학생 학년은 초5, 디딤돌은 초6 1학기, 쎈은 중1 1학기 · 겨울방학 때 했던 쎈 초5 2학기를 다시 추가하는 것도 가능합니다.</div>
      </section>
      <section class="panel stack"><div><strong>정규 수업 시간표</strong><div class="muted small">학생 등록과 동시에 요일과 교시를 선택합니다.</div></div>
        <div class="weekly-period-grid">${DAYS.map(day => `<div class="day-column"><div class="day-title">${day}</div>${periodOptions().map(period => `<button type="button" class="${slots.some(slot => slot.day === day && slot.period === period) ? "selected" : ""}" data-action="pickStudentFormSlot" data-day="${day}" data-period-name="${escapeHtml(period)}">${periodTimeLabel(period)}</button>`).join("")}</div>`).join("")}</div>
        <input type="hidden" name="slots" value="${escapeHtml(JSON.stringify(slots))}" />
        <label>담당 선생님 <span class="muted small">여러 명 클릭해서 선택</span>${teacherPickerHtml(teacherIds, toList(state.teachers).filter(t => t.active))}</label>
      </section>
      <div class="form-actions"><button type="button" data-action="closeModal">취소</button><button class="primary" type="submit">${student ? "저장" : "등록"}</button></div>
    </form>
  `;
}


function renderHomeNotices() {
  const today = todayIso();
  const notices = toList(state.academicEvents)
    .filter(item => item.type === "안내" && (canTeacher() || item.visibility === "전체"))
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const active = notices.filter(item => item.startDate <= today && today <= item.endDate);
  const other = notices.filter(item => item.startDate > today || item.endDate < today);
  // 선생님·관리자 화면: 제목만 보이고, 누르면 내용이 펼쳐짐
  const folded = item => `<details class="home-notice home-notice-fold"><summary><strong>${escapeHtml(item.title)}</strong><span class="muted small">${escapeHtml(item.startDate.slice(5).replace('-', '/'))}~${escapeHtml(item.endDate.slice(5).replace('-', '/'))}</span></summary><div class="home-notice-target">${escapeHtml(noticeTargetLabel(item))}</div><p class="notice-copy">${escapeHtml(item.note)}</p>${canAdmin() ? `<div class="home-notice-actions"><button data-action="openNotice" data-id="${escapeHtml(item.id)}">수정</button></div>` : ""}</details>`;
  const plain = item => `<article class="home-notice"><div class="between"><strong>${escapeHtml(item.title)}</strong>${canAdmin() ? `<button data-action="openNotice" data-id="${escapeHtml(item.id)}">수정</button>` : ""}</div><p class="notice-copy">${escapeHtml(item.note)}</p><div class="muted small">${escapeHtml(item.startDate)} ~ ${escapeHtml(item.endDate)}${item.visibility === "내부" ? " · 직원 전용" : ""}</div></article>`;
  const card = item => canTeacher() ? folded(item) : plain(item);
  return `<section class="panel stack home-notices" aria-label="공지사항"><div class="between"><div class="home-notices-heading"><h2 class="section-title"><span aria-hidden="true">📢</span> 공지사항</h2>${!active.length ? `<p class="home-notices-empty muted">현재 게시 중인 공지가 없습니다.</p>` : ""}</div>${canAdmin() ? `<button data-action="openNotice">공지 쓰기</button>` : ""}</div>${active.map(card).join("")}${canAdmin() && other.length ? `<details><summary>예정·지난 공지 ${other.length}개</summary>${other.map(card).join("")}</details>` : ""}</section>`;
}

const noticeDrafts = new Map();
function noticeDraftKey(id = "") { return `eagle-notice-draft:${session?.id || ""}:${id || "new"}`; }
function rememberNoticeDraft(event) {
  const form = event.target.closest('[data-form="notice"]');
  if (!form || !session) return;
  const draft = Object.fromEntries(new FormData(form));
  const key = noticeDraftKey(draft.id);
  noticeDrafts.set(key, draft);
  try { localStorage.setItem(key, JSON.stringify(draft)); } catch { /* Keep the in-memory copy. */ }
}
function readNoticeDraft(id) {
  const key = noticeDraftKey(id);
  if (noticeDrafts.has(key)) return noticeDrafts.get(key);
  try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
}

function renderNoticeForm() {
  const saved = toList(state.academicEvents).find(item => item.id === modal.noticeId && item.type === "안내");
  const draft = readNoticeDraft(modal.noticeId);
  const item = draft ? { ...saved, ...draft } : saved;
  return `<form class="stack" data-form="notice"><div class="between"><h2 class="section-title">${saved ? "공지 수정" : "공지 쓰기"}</h2><button type="button" data-action="closeModal">닫기</button></div>
    <input type="hidden" name="id" value="${escapeHtml(item?.id || "")}" />
    <label>제목<input name="title" maxlength="150" value="${escapeHtml(item?.title || "")}" placeholder="예: 추석 연휴 수업 안내" required /></label>
    <label>내용<textarea name="note" rows="6" placeholder="안내할 내용을 적어주세요." required>${escapeHtml(item?.note || "")}</textarea></label>
    <div class="grid two"><label>게시 시작<input type="date" name="startDate" value="${item?.startDate || todayIso()}" required /></label><label>게시 종료<input type="date" name="endDate" value="${item?.endDate || addDays(todayIso(), 7)}" required /></label></div>
    ${renderNoticeAudience(item)}
    <p class="muted small">입력 내용은 이 기기에 임시저장됩니다. 공지 등록을 눌러야 게시됩니다.</p>
    <div class="form-actions"><button type="button" data-action="closeModal">취소</button><button type="submit" class="primary">${saved ? "저장" : "공지 등록"}</button></div></form>`;
}

// ---- 공지 대상: 학생/학부모 + 학교급·학년·학교·개별 학생 ----
const NOTICE_GRADES = ["초1","초2","초3","초4","초5","초6","중1","중2","중3","고1","고2","고3"];
function noticeAudienceValue(item) {
  if (item?.visibility === "내부") return "staff";
  return item?.audience === "student" || item?.audience === "parent" ? item.audience : "all";
}
function parseNoticeTarget(value) {
  if (!value) return {};
  if (typeof value === "object") return value;
  try { return JSON.parse(value) || {}; } catch { return {}; }
}
function noticeTargetStudents(target) {
  const t = parseNoticeTarget(target);
  const any = ["levels","grades","schools","students"].some(k => (t[k] || []).length);
  return toList(state.students).filter(st => !any
    || (t.levels || []).includes(String(st.schoolYear || "").slice(0, 1))
    || (t.grades || []).includes(st.schoolYear || "")
    || (t.schools || []).includes(st.schoolName || "")
    || (t.students || []).includes(st.id));
}
function noticeTargetLabel(item) {
  if (item.visibility === "내부") return "직원 전용";
  const who = { all: "학생·학부모", student: "학생", parent: "학부모" }[item.audience || "all"] || "학생·학부모";
  const t = parseNoticeTarget(item.target);
  const names = (t.students || []).map(id => toList(state.students).find(st => st.id === id)?.name).filter(Boolean);
  const parts = [...(t.levels || []).map(l => l + "등부"), ...(t.grades || []), ...(t.schools || []), ...(names.length > 3 ? [`${names.slice(0, 3).join("·")} 외 ${names.length - 3}명`] : names)];
  return parts.length ? `${who} · ${parts.join(", ")}` : `${who} 전체`;
}
function renderNoticeAudience(item) {
  const audience = noticeAudienceValue(item);
  const t = parseNoticeTarget(item?.target);
  const students = [...toList(state.students)].sort((a, b) => (a.name || "").localeCompare(b.name || "", "ko"));
  const schools = [...new Set(students.map(st => st.schoolName).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));
  const grades = NOTICE_GRADES.filter(g => students.some(st => st.schoolYear === g));
  const box = (kind, value, label, checked) => `<label class="notice-chip"><input type="checkbox" data-notice-target="${kind}" value="${escapeHtml(value)}" ${checked ? "checked" : ""}/><span>${escapeHtml(label)}</span></label>`;
  const has = (k, v) => (t[k] || []).includes(v);
  const picked = ["levels","grades","schools","students"].some(k => (t[k] || []).length);
  return `<label>보는 사람<select name="audience" data-notice-audience>
      <option value="all" ${audience === "all" ? "selected" : ""}>학생 + 학부모</option>
      <option value="student" ${audience === "student" ? "selected" : ""}>학생만</option>
      <option value="parent" ${audience === "parent" ? "selected" : ""}>학부모만</option>
      <option value="staff" ${audience === "staff" ? "selected" : ""}>직원 전용</option>
    </select></label>
    <input type="hidden" name="target" value="${escapeHtml(JSON.stringify(t))}" />
    <details class="notice-target" ${picked ? "open" : ""} ${audience === "staff" ? "hidden" : ""}>
      <summary>받는 그룹 고르기 <span class="muted small" data-notice-count>${picked ? "" : "· 고르지 않으면 모두에게"}</span></summary>
      <p class="muted small">고른 그룹 중 하나라도 해당하는 학생에게 보여요. 학부모 공지는 그 학생의 학부모에게 보여요.</p>
      <div class="notice-group"><strong>학교급</strong><div class="notice-chips">${["초","중","고"].map(l => box("levels", l, l + "등부", has("levels", l))).join("")}</div></div>
      ${grades.length ? `<div class="notice-group"><strong>학년</strong><div class="notice-chips">${grades.map(g => box("grades", g, g, has("grades", g))).join("")}</div></div>` : ""}
      ${schools.length ? `<div class="notice-group"><strong>학교</strong><div class="notice-chips">${schools.map(sc => box("schools", sc, sc, has("schools", sc))).join("")}</div></div>` : ""}
      <div class="notice-group"><strong>학생 개별 선택</strong><input type="search" data-notice-search placeholder="이름으로 찾기" aria-label="학생 이름으로 찾기" />
        <div class="notice-chips notice-students">${students.map(st => `<span data-notice-student="${escapeHtml(st.name || "")}">${box("students", st.id, `${st.name || ""} ${st.schoolYear || ""}`.trim(), has("students", st.id))}</span>`).join("")}</div></div>
    </details>`;
}
function syncNoticeTarget(form) {
  const t = {};
  form.querySelectorAll("[data-notice-target]:checked").forEach(el => { (t[el.dataset.noticeTarget] ||= []).push(el.value); });
  form.querySelector('input[name="target"]').value = JSON.stringify(t);
  const any = Object.keys(t).length;
  const count = form.querySelector("[data-notice-count]");
  if (count) count.textContent = any ? `· 학생 ${noticeTargetStudents(t).length}명 해당` : "· 고르지 않으면 모두에게";
  const staffOnly = form.querySelector("[data-notice-audience]")?.value === "staff";
  const details = form.querySelector(".notice-target");
  if (details) details.hidden = staffOnly;
}

async function saveNotice(data) {
  if (!canAdmin()) return false;
  if (!data.title?.trim() || !data.note?.trim()) { showMessage("제목과 내용을 입력해주세요."); return false; }
  if (!data.startDate || !data.endDate || data.endDate < data.startDate) { showMessage("게시 종료일은 시작일 이후로 선택해주세요."); return false; }
  if (!["all", "student", "parent", "staff"].includes(data.audience)) return false;
  const staffOnly = data.audience === "staff";
  const target = staffOnly ? {} : parseNoticeTarget(data.target);
  if (!staffOnly && Object.keys(target).length && !noticeTargetStudents(target).length) { showMessage("고른 그룹에 해당하는 학생이 없어요. 그룹을 다시 확인해주세요."); return false; }
  const payload = { title: data.title.trim(), note: data.note.trim(), start_date: data.startDate, end_date: data.endDate, type: "안내",
    visibility: staffOnly ? "내부" : "전체", audience: staffOnly ? "all" : data.audience, target };
  const query = supabase.from("academic_events");
  const { error } = await (data.id ? query.update(payload).eq("id", data.id).eq("type", "안내") : query.insert(payload));
  if (error) { showMessage(`공지 저장 실패: ${error.message}`); return false; }
  const draftKey = noticeDraftKey(data.id);
  noticeDrafts.delete(draftKey);
  try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
  await loadAllData();
}

function renderAcademicEventList() {
  const events = [...toList(state.academicEvents)].sort((a, b) => a.startDate.localeCompare(b.startDate));
  if (!events.length) return `<div class="empty">등록된 학사일정이 없습니다.</div>`;
  return `<div class="list">${events.map(item => `<div class="between event-card"><div><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.startDate)}${item.endDate !== item.startDate ? ` ~ ${escapeHtml(item.endDate)}` : ""} · ${escapeHtml(item.type)} · ${escapeHtml(item.visibility)}</span></div><button class="danger" data-action="deleteAcademicEvent" data-id="${item.id}">삭제</button></div>`).join("")}</div>`;
}

function renderAcademicEventForm() {
  return `<form class="stack" data-form="academicEvent"><div class="between"><h2 class="section-title">학사일정 등록</h2><button type="button" data-action="closeModal">닫기</button></div>
    <label>일정명 <input name="title" placeholder="예: 여름방학, 단원평가" required /></label>
    <div class="grid two"><label>시작일 <input type="date" name="startDate" value="${todayIso()}" required /></label><label>종료일 <input type="date" name="endDate" value="${todayIso()}" required /></label></div>
    <div class="grid two"><label>구분 <select name="type"><option value="휴원">휴원 · 학원 방학 · 재량휴업</option><option>공휴일</option><option>시험</option><option>특강</option><option>안내</option></select></label><label>공개 <select name="visibility"><option>전체</option><option>내부</option></select></label></div>
    <label>메모 <textarea name="note" placeholder="필요한 안내만 간단히 입력"></textarea></label>
    <div class="form-actions"><button type="button" data-action="closeModal">취소</button><button class="primary" type="submit">등록</button></div></form>`;
}

function renderTeacherForm(teacher = null) {
  return `
    <form class="stack" data-form="${teacher ? "teacherEdit" : "teacher"}">
      <div class="between"><h2 class="section-title">${teacher ? "강사 수정" : "강사 등록"}</h2><button type="button" data-action="closeModal">닫기</button></div>
      ${teacher ? `<input type="hidden" name="id" value="${teacher.id}" />` : ""}
      <div class="grid two">
        <label>표시 이름 <input name="name" value="${escapeHtml(teacher?.name || "")}" required /></label>
        <label>로그인 아이디 <input name="loginId" value="${escapeHtml(teacher?.loginId || "")}" required /></label>
      </div>
      <label>전화번호 <input name="phone" data-phone inputmode="numeric" maxlength="13" placeholder="010-0000-0000" value="${escapeHtml(teacher?.phone || "")}" required /></label>
      <label>권한 <select name="role"><option value="teacher" ${teacher?.role === "teacher" ? "selected" : ""}>강사</option><option value="assistant" ${teacher?.role === "assistant" ? "selected" : ""}>조교</option><option value="deputy" ${teacher?.role === "deputy" ? "selected" : ""}>부원장</option><option value="admin" ${teacher?.role === "admin" ? "selected" : ""}>관리자</option></select></label>
      <label>비밀번호${teacher ? " (변경 시에만 입력)" : ""} <input name="password" type="password" minlength="4" autocomplete="new-password" placeholder="${teacher ? "비워두면 비밀번호를 바꾸지 않음" : "비워두면 1234로 자동 생성"}" /></label>
      <div class="muted small">신규 계정의 초기 비밀번호는 1234입니다.</div>
      <div class="form-actions"><button type="button" data-action="closeModal">취소</button><button class="primary" type="submit">${teacher ? "저장" : "등록"}</button></div>
    </form>
  `;
}

function renderPeriodTable() {
  const periods = orderedPeriods();
  if (!periods.length) return `<div class="empty">등록된 교시가 없습니다. 교시를 추가해주세요.</div>`;
  return `
    <div class="table-wrap">
      <table>
        <thead><tr><th>시간</th><th></th></tr></thead>
        <tbody>${periods.map(p => `
          <tr>
            <td>${periodTimeLabel(p.name)} ${!p.active ? `<span class="badge bad">숨김</span>` : ""}</td>
            <td class="toolbar">
              <button data-action="editPeriod" data-id="${p.id}">수정</button>
              <button title="위로 이동" aria-label="${escapeHtml(p.name)} 위로 이동" data-action="movePeriodUp" data-id="${p.id}">↑</button>
              <button title="아래로 이동" aria-label="${escapeHtml(p.name)} 아래로 이동" data-action="movePeriodDown" data-id="${p.id}">↓</button>
              <button data-action="togglePeriod" data-id="${p.id}">${p.active ? "숨김" : "복구"}</button>
              <button class="danger" data-action="deletePeriod" data-id="${p.id}">삭제</button>
            </td>
          </tr>
        `).join("")}</tbody>
      </table>
    </div>
  `;
}

function renderPeriodManager() {
  return `
    <div class="stack">
      <div class="between">
        <h2 class="section-title">교시/시간 관리</h2>
        <div class="toolbar"><button type="button" data-action="sortPeriodsByTime">시간순 정렬</button><button type="button" data-action="closeModal">닫기</button></div>
      </div>
      ${renderPeriodTable()}
      ${renderPeriodForm(true)}
    </div>
  `;
}

function renderPeriodForm(compact = false, period = null) {
  return `
    <form class="stack" data-form="${period ? "periodEdit" : "period"}">
      <div class="between">
        <h2 class="section-title">${period ? "교시/시간 수정" : "교시/시간 생성"}</h2>
        ${compact ? "" : `<button type="button" data-action="closeModal">닫기</button>`}
      </div>
      ${period ? `<input type="hidden" name="id" value="${period.id}" />` : ""}
      <div class="grid two">
        <label>시작 시간 <input name="startTime" type="time" value="${escapeHtml(period?.startTime || "")}" required /></label>
        <label>종료 시간 <input name="endTime" type="time" value="${escapeHtml(period?.endTime || "")}" required /></label>
      </div>
      <div class="muted small">이름은 시작-종료 시간으로 자동 생성돼요 (예: 1300-1350).</div>
      <div class="form-actions"><button type="button" data-action="closeModal">취소</button><button class="primary" type="submit">${period ? "저장" : "생성"}</button></div>
    </form>
  `;
}

// 시간표 배정 / 교재 일괄 설정 두 화면이 똑같은 "학생 여러 명 고르기" 패턴을
// 쓰고 있어서(둘 다 106명 전체를 카드로 쭉 나열), 이름 검색 + 학년/학교 필터를
// 공용 헬퍼로 만들어 같이 씁니다. 한 번에 모달이 하나만 열려 있으니
// modal.pickerQuery/pickerGrade/pickerSchool 필드를 그대로 공유해도 안전해요.
function studentPickerList(activeStudents) {
  const query = (modal.pickerQuery || "").trim();
  const grade = modal.pickerGrade || "";
  const school = modal.pickerSchool || "";
  return activeStudents.filter(student => {
    if (modal.pickerLevel && !(student.schoolYear || "").startsWith(modal.pickerLevel)) return false;
    if (grade && student.schoolYear !== grade) return false;
    if (school && student.schoolName !== school) return false;
    if (query && !(`${student.name} ${student.loginId}`).includes(query)) return false;
    return true;
  });
}

function renderStudentPickerFilters(activeStudents) {
  const schools = [...new Set(activeStudents.map(student => student.schoolName).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));
  const query = modal.pickerQuery || "";
  const grade = modal.pickerGrade || "";
  const school = modal.pickerSchool || "";
  return `
    <div class="grid three">
      <div class="search-with-button">
        <input data-action="searchPickerStudent" value="${escapeHtml(query)}" placeholder="학생 이름으로 검색" />
        <button type="button" data-action="searchPickerStudentGo">검색</button>
      </div>
      <select data-action="filterPickerLevel" aria-label="학교급"><option value="">초·중·고 전체</option>${["초","중","고"].map(v=>`<option value="${v}" ${modal.pickerLevel===v?"selected":""}>${v}등</option>`).join("")}</select>
      <select data-action="filterPickerGrade">
        <option value="">학년 전체</option>
        ${GRADES.filter(g=>!modal.pickerLevel||g.startsWith(modal.pickerLevel)).map(g => `<option value="${g}" ${g === grade ? "selected" : ""}>${g}</option>`).join("")}
      </select>
      <select data-action="filterPickerSchool">
        <option value="">학교 전체</option>
        ${schools.map(sc => `<option value="${escapeHtml(sc)}" ${sc === school ? "selected" : ""}>${escapeHtml(sc)}</option>`).join("")}
      </select>
    </div>
  `;
}

function renderScheduleForm() {
  const selectedSlots = toList(modal.scheduleSlots);
  const activeStudents = toList(state.students).filter(s => s.active);
  const pickerStudents = studentPickerList(activeStudents);
  const selectedStudentIds = toList(modal.scheduleStudentIds);
  const selectedStudentSchedules = toList(state.schedules).filter(schedule => selectedStudentIds.includes(schedule.studentId));
  return `
    <form class="stack" data-form="schedule">
      <div class="between"><h2 class="section-title">시간표 배정</h2><button type="button" data-action="closeModal">닫기</button></div>
      <label>학생 중복 선택
        ${renderStudentPickerFilters(activeStudents)}
        <div class="muted small">${pickerStudents.length}명 표시 중 (전체 ${activeStudents.length}명)</div>
        <div class="student-picker">
          ${pickerStudents.map(student => `<button type="button" class="student-button ${selectedStudentIds.includes(student.id) ? "selected" : ""}" data-action="pickScheduleStudent" data-id="${student.id}">${escapeHtml(student.name)}<span>${escapeHtml(student.schoolYear || student.loginId)}</span></button>`).join("")}
        </div>
        <input type="hidden" name="studentIds" value="${escapeHtml(JSON.stringify(selectedStudentIds))}" />
      </label>
      <div class="panel stack">
        <strong>이미 배정된 시간</strong>
        <div data-selected-schedules>
        ${selectedStudentSchedules.length ? `
          <div class="list">
            ${selectedStudentSchedules.map(schedule => `
              <div class="between">
                <span>${escapeHtml(studentName(schedule.studentId))} · ${escapeHtml(schedule.day)} · ${periodTimeInline(schedule.period)} · ${escapeHtml(schedule.lessonType || "정규")} · ${toList(schedule.teacherIds).map(teacherName).join(", ")}</span>
                <span class="toolbar">
                  <button type="button" data-action="editSchedule" data-id="${schedule.id}">수정</button>
                  <button type="button" class="danger" data-action="deleteSchedule" data-id="${schedule.id}">삭제</button>
                </span>
              </div>
            `).join("")}
          </div>
        ` : `<div class="empty">선택한 학생의 배정 시간이 없습니다.</div>`}
        </div>
      </div>
      <label>요일별 교시
        <div class="weekly-period-grid">
          ${DAYS.map(day => `
            <div class="day-column">
              <div class="day-title">${day}</div>
              ${periodOptions().map(period => `
                <button
                  type="button"
                  class="${selectedSlots.some(slot => slot.day === day && slot.period === period) ? "selected" : ""}"
                  data-action="pickScheduleSlot"
                  data-day="${day}"
                  data-period-name="${escapeHtml(period)}"
                >${periodTimeLabel(period)}</button>
              `).join("")}
            </div>
          `).join("")}
        </div>
        <input type="hidden" name="slots" value="${escapeHtml(JSON.stringify(selectedSlots))}" />
      </label>
      <label>수업 구분 <select name="lessonType">${LESSON_TYPES.map(v => `<option>${v}</option>`).join("")}</select></label>
      <label>담당 선생님 복수 선택
        ${teacherPickerHtml([], toList(state.teachers).filter(t => t.active && ["teacher", "admin", "deputy"].includes(t.role)))}
      </label>
      <div class="form-actions"><button type="button" data-action="closeModal">취소</button><button class="primary" type="submit">배정</button></div>
    </form>
  `;
}

function renderEditScheduleForm(schedule = {}) {
  const selectedDay = schedule.day || DAYS[0];
  const selectedPeriod = schedule.period || periodOptions()[0];
  return `
    <form class="stack" data-form="scheduleEdit">
      <div class="between">
        <h2 class="section-title">배정 시간 수정</h2>
        <button type="button" data-action="closeModal">닫기</button>
      </div>
      <input type="hidden" name="id" value="${escapeHtml(schedule.id || "")}" />
      <div class="badge">${escapeHtml(studentName(schedule.studentId))}</div>
      <label>요일별 교시
        <div class="weekly-period-grid">
          ${DAYS.map(day => `
            <div class="day-column">
              <div class="day-title">${day}</div>
              ${periodOptions().map(period => `
                <button
                  type="button"
                  class="${day === selectedDay && period === selectedPeriod ? "selected" : ""}"
                  data-action="pickEditScheduleSlot"
                  data-day="${day}"
                  data-period-name="${escapeHtml(period)}"
                >${periodTimeLabel(period)}</button>
              `).join("")}
            </div>
          `).join("")}
        </div>
        <input type="hidden" name="day" value="${escapeHtml(selectedDay)}" />
        <input type="hidden" name="period" value="${escapeHtml(selectedPeriod)}" />
      </label>
      <label>수업 구분 <select name="lessonType">${LESSON_TYPES.map(v => `<option ${v === (schedule.lessonType || "정규") ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label>담당 선생님 복수 선택
        ${teacherPickerHtml(toList(schedule.teacherIds), toList(state.teachers).filter(t => t.active && ["teacher", "admin", "deputy"].includes(t.role)))}
      </label>
      <div class="form-actions">
        <button type="button" data-action="closeModal">취소</button>
        <button class="primary" type="submit">저장</button>
      </div>
    </form>
  `;
}

function renderBulkMaterialForm() {
  const draft=modal.materialDraft||{};
  const selectedStudentIds = toList(modal.materialStudentIds);
  const activeStudents = toList(state.students).filter(s => s.active);
  const pickerStudents = studentPickerList(activeStudents);
  return `
    <form class="stack" data-form="bulkMaterial">
      <div class="between"><h2 class="section-title">교재 일괄 설정</h2><button type="button" data-action="closeModal">닫기</button></div>
      <div class="grid two">
        <label>교재명 <select name="material"><option value="">선택 안 함</option>${toList(state.materials).map(m => `<option ${draft.material===m?"selected":""}>${escapeHtml(m)}</option>`).join("")}</select></label>
        <label>교재 직접입력 <input name="materialCustom" value="${escapeHtml(draft.materialCustom||'')}" placeholder="목록에 없으면 입력" /></label>
      </div>
      <div class="grid two">
        <label>교재 학년 <select name="grade" required><option value="">학년 선택</option>${GRADES.map(g => `<option ${draft.grade===g?"selected":""}>${g}</option>`).join("")}</select></label>
        <label>학기 <select name="term">${TERMS.map(t => `<option ${draft.term===t?"selected":""}>${t}</option>`).join("")}</select></label>
      </div>
      <label>학생 중복 선택
        <div class="muted small">학생의 현재 학년으로 검색합니다. 교재 학년과 달라도 선택할 수 있습니다.</div>
        ${renderStudentPickerFilters(activeStudents)}
        <div class="toolbar"><button type="button" data-action="selectVisibleMaterialStudents">검색 결과 전체 선택</button><button type="button" data-action="clearMaterialStudents">전체 선택 해제</button></div>
        <div class="muted small">${pickerStudents.length}명 표시 중 (전체 ${activeStudents.length}명)</div>
        <div class="student-picker">
          ${pickerStudents.map(student => `<button type="button" class="student-button ${selectedStudentIds.includes(student.id) ? "selected" : ""}" data-action="pickMaterialStudent" data-id="${student.id}">${escapeHtml(student.name)}<span>${escapeHtml(student.schoolYear || student.loginId)}</span></button>`).join("")}
        </div>
        <input type="hidden" name="studentIds" value="${escapeHtml(JSON.stringify(selectedStudentIds))}" />
        <div class="muted small" data-material-count>${selectedStudentIds.length}명 선택됨</div>
      </label>
      <div class="muted small">선택한 학생 전원에게 이 교재·학년·학기가 적용됩니다. 그 학생이 이미 갖고 있던 다른 교재는 그대로 유지되고, 같은 교재가 이미 있으면 학년·학기만 갱신돼요.</div>
      <div class="form-actions"><button type="button" data-action="closeModal">취소</button><button class="primary" type="submit">적용</button></div>
    </form>
  `;
}

function bindRouteEvents() {
  ensureGlobalListeners();
}

function handleGlobalClick(event) {
  const routeButton = event.target.closest("button[data-route]");
  if (routeButton) {
    event.preventDefault();
    route = routeButton.dataset.route;
    modal = null;
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
    return;
  }

  const periodButton = event.target.closest("button[data-period]");
  if (periodButton) {
    event.preventDefault();
    selectedPeriod = periodButton.dataset.period;
    selectedStudents.clear();
    render();
    return;
  }

  const studentButton = event.target.closest("button[data-student]");
  if (studentButton) {
    event.preventDefault();
    const sid = studentButton.dataset.student;
    selectedStudents.has(sid) ? selectedStudents.delete(sid) : selectedStudents.add(sid);
    render();
    return;
  }

  const actionButton = event.target.closest("button[data-action]");
  if (actionButton) {
    if (actionButton.getAttribute("type") === "submit") return;
    event.preventDefault();
    const nonRenderingAction = handleNonRenderingAction(actionButton);
    if (nonRenderingAction) return;
    handleAction({ currentTarget: actionButton });
  }
}

function handleNonRenderingAction(button) {
  const action = button.dataset.action;
  if (action === "exportData") {
    exportData();
    return true;
  }

  if (action === "importData") {
    document.getElementById("dataImportInput")?.click();
    return true;
  }

  if (action === "openStudentExcelImport") {
    document.getElementById("studentExcelInput")?.click();
    return true;
  }

  if (action === "buildAiPrompt") {
    buildAiPrompt(button);
    return true;
  }

  if (action === "applyAiSuggestion") {
    applyAiSuggestion(button);
    return true;
  }

  if (action === "toggleFormTeacher") {
    const picker = button.closest("[data-teacher-picker]");
    const hidden = picker?.nextElementSibling;
    if (!hidden || hidden.name !== "teacherIds") return true;
    let ids = [];
    try { ids = JSON.parse(hidden.value || "[]"); } catch { ids = []; }
    const id = button.dataset.id;
    ids = ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id];
    hidden.value = JSON.stringify(ids);
    button.classList.toggle("selected");
    return true;
  }

  // 형제/자매 선택은 modal.siblingIds에 저장해둬야, 검색/학년/학교 필터로
  // 폼 전체가 다시 그려져도(renderStudentPickerFilters 쪽 액션들) 선택이 안 풀립니다.
  if (action === "toggleFormSibling") {
    const id = button.dataset.id;
    const selected = new Set(toList(modal.siblingIds));
    selected.has(id) ? selected.delete(id) : selected.add(id);
    modal.siblingIds = Array.from(selected);
    button.classList.toggle("selected");
    const form = button.closest("form");
    form.elements.siblingIds.value = JSON.stringify(modal.siblingIds);
    return true;
  }

  if (action === "addMaterialPlanRow") {
    const list = button.closest("form")?.querySelector("[data-material-plan-list]");
    if (list) list.insertAdjacentHTML("beforeend", materialPlanRowHtml({ grade: list.closest("form").elements.schoolYear?.value || "" }, materialRowSeq++));
    return true;
  }

  if (action === "removeMaterialPlanRow") {
    const row = button.closest("[data-material-row]");
    const list = row?.closest("[data-material-plan-list]");
    row?.remove();
    // 마지막 한 줄까지 지우면 다시 넣을 수 없게 되니, 빈 줄 하나는 항상 남겨둡니다.
    if (list && !list.querySelector("[data-material-row]")) {
      list.insertAdjacentHTML("beforeend", materialPlanRowHtml({}, materialRowSeq++));
    }
    return true;
  }

  if (action === "pickGrade") {
    const form = button.closest("form");
    form.querySelectorAll("[data-action='pickGrade']").forEach(item => item.classList.remove("selected"));
    button.classList.add("selected");
    form.elements.schoolYear.value = button.dataset.grade;
    return true;
  }

  if (action === "pickStudentFormSlot") {
    const form = button.closest("form");
    let slots = [];
    try { slots = JSON.parse(form.elements.slots.value || "[]"); } catch { slots = []; }
    const exists = slots.some(slot => slot.day === button.dataset.day && slot.period === button.dataset.periodName);
    slots = exists ? slots.filter(slot => !(slot.day === button.dataset.day && slot.period === button.dataset.periodName)) : [...slots, { day: button.dataset.day, period: button.dataset.periodName }];
    form.elements.slots.value = JSON.stringify(slots);
    button.classList.toggle("selected");
    return true;
  }

  if (action === "pickScheduleStudent") {
    const studentId = button.dataset.id;
    const selected = new Set(toList(modal.scheduleStudentIds));
    selected.has(studentId) ? selected.delete(studentId) : selected.add(studentId);
    modal.scheduleStudentIds = Array.from(selected);
    button.classList.toggle("selected");
    const form = button.closest("form");
    form.elements.studentIds.value = JSON.stringify(modal.scheduleStudentIds);
    updateSelectedScheduleList(form);
    return true;
  }

  if (action === "pickMaterialStudent") {
    const studentId = button.dataset.id;
    const selected = new Set(toList(modal.materialStudentIds));
    selected.has(studentId) ? selected.delete(studentId) : selected.add(studentId);
    modal.materialStudentIds = Array.from(selected);
    button.classList.toggle("selected");
    const form = button.closest("form");
    form.elements.studentIds.value = JSON.stringify(modal.materialStudentIds);
    const countEl = form.querySelector("[data-material-count]");
    if (countEl) countEl.textContent = `${modal.materialStudentIds.length}명 선택됨`;
    return true;
  }

  if (action === "pickScheduleSlot") {
    const day = button.dataset.day;
    const period = button.dataset.periodName;
    const slots = toList(modal.scheduleSlots);
    const exists = slots.some(slot => slot.day === day && slot.period === period);
    modal.scheduleSlots = exists
      ? slots.filter(slot => !(slot.day === day && slot.period === period))
      : [...slots, { day, period }];
    button.classList.toggle("selected");
    const form = button.closest("form");
    form.elements.slots.value = JSON.stringify(modal.scheduleSlots);
    return true;
  }

  if (action === "pickEditScheduleSlot") {
    const form = button.closest("form");
    form.querySelectorAll("[data-action='pickEditScheduleSlot']").forEach(item => item.classList.remove("selected"));
    button.classList.add("selected");
    form.elements.day.value = button.dataset.day;
    form.elements.period.value = button.dataset.periodName;
    return true;
  }

  return false;
}

function updateSelectedScheduleList(form) {
  const target = form.querySelector("[data-selected-schedules]");
  if (!target) return;
  const selectedStudentIds = toList(modal.scheduleStudentIds);
  const schedules = toList(state.schedules).filter(schedule => selectedStudentIds.includes(schedule.studentId));
  target.innerHTML = schedules.length ? `
    <div class="list">
      ${schedules.map(schedule => `
        <div class="between">
          <span>${escapeHtml(studentName(schedule.studentId))} · ${escapeHtml(schedule.day)} · ${periodTimeInline(schedule.period)} · ${escapeHtml(schedule.lessonType || "정규")} · ${toList(schedule.teacherIds).map(teacherName).join(", ")}</span>
          <span class="toolbar">
            <button type="button" data-action="editSchedule" data-id="${schedule.id}">수정</button>
            <button type="button" class="danger" data-action="deleteSchedule" data-id="${schedule.id}">삭제</button>
          </span>
        </div>
      `).join("")}
    </div>
  ` : `<div class="empty">선택한 학생의 배정 시간이 없습니다.</div>`;
}

async function buildAiPrompt(button) {
  const form = button.closest("form");
  const output = form?.querySelector("[data-ai-prompt-output]");
  const preview = form?.querySelector("[data-ai-preview-output]");
  const target = form?.querySelector("[data-ai-target]");
  if (!form || !output || !preview || !target) return;
  const kind = button.dataset.aiKind;
  const data = Object.fromEntries(new FormData(form).entries());
  const source = (data[kind] || "").trim();
  output.value = aiPromptText(kind, source);
  target.value = kind;
  if (!source) {
    preview.value = "먼저 해당 입력칸에 원문을 작성한 뒤 다시 점검해주세요.";
    return;
  }
  // 실제 Claude API를 호출하는 ai-polish Edge Function으로 다듬어달라고 요청합니다
  // (예전에는 buildAiSuggestion()이 원문 앞뒤에 고정 문구만 붙였는데, 이제 진짜로
  // 다시 써줍니다). 응답이 오기 전까지는 미리보기 칸에 로딩 문구를 보여줍니다.
  preview.value = "AI가 문장을 다듬는 중이에요...";
  button.disabled = true;
  const { data: result, error } = await invokeAdmin("ai-polish", { kind, source });
  button.disabled = false;
  if (error) {
    preview.value = `문장 다듬기에 실패했어요: ${error}`;
    return;
  }
  preview.value = result.text;
  preview.focus();
  preview.setSelectionRange(preview.value.length, preview.value.length);
}

function applyAiSuggestion(button) {
  const form = button.closest("form");
  const preview = form?.querySelector("[data-ai-preview-output]");
  const target = form?.querySelector("[data-ai-target]")?.value;
  if (!form || !preview || !target || !form.elements[target]) return;
  if (!preview.value.trim()) {
    showMessage("먼저 점검할 항목을 선택해주세요.");
    return;
  }
  form.elements[target].value = preview.value.trim();
  form.elements[target].dispatchEvent(new Event("input", { bubbles: true }));
}

function aiPromptText(kind, source = "") {
  const subject = aiPromptSubject(kind);
  return [
    "역할: 수학학원 학습 알림장을 작성하는 선생님",
    `작성 대상: ${subject.title}`,
    `요청: ${subject.instruction}`,
    "조건: 과장하지 말고, 한글 맞춤법을 자연스럽게 고치고, 2~4문장으로 작성해주세요.",
    "원문:",
    source || "(작성한 글이 여기에 자동으로 들어갑니다.)"
  ].join("\n");
}

function aiPromptSubject(kind) {
  return {
    content: {
      title: "수업내용",
      instruction: "학부모가 읽기 좋은 알림장 문장으로, 오늘 배운 개념과 학생의 학습 태도가 자연스럽게 드러나게 다듬어주세요."
    },
    assignment: {
      title: "오늘의 과제",
      instruction: "학생이 해야 할 과제를 명확하고 간결하게 정리하고, 학부모가 확인할 수 있는 문장으로 다듬어주세요."
    },
    parentMessage: {
      title: "학부모님께 드리는 글",
      instruction: "학부모님께 전달하는 정중하고 따뜻한 문장으로 다듬어주세요. 걱정 표현은 부드럽게, 필요한 협조 사항은 구체적으로 써주세요."
    },
    studentMessage: {
      title: "학생에게 보내는 글",
      instruction: "학생에게 직접 전하는 짧고 따뜻한 격려 문장으로 다듬어주세요. 다음 행동이 분명하게 느껴지면 좋겠습니다."
    }
  }[kind] || {
    title: "알림장 문장",
    instruction: "읽기 좋은 알림장 문장으로 다듬어주세요."
  };
}

function handleGlobalSubmit(event) {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  handleForm(form);
}

function handleGlobalInput(event) {
  const noticeForm = event.target.closest('form[data-form="notice"]');
  if (noticeForm) {
    if (event.target.matches("[data-notice-search]")) {
      const q = event.target.value.trim();
      noticeForm.querySelectorAll("[data-notice-student]").forEach(el => { el.hidden = !!q && !el.dataset.noticeStudent.includes(q); });
    }
    if (event.target.matches("[data-notice-target], [data-notice-audience]")) syncNoticeTarget(noticeForm);
  }
  const bulkForm=event.target.closest('form[data-form="bulkMaterial"]');
  if(bulkForm)modal.materialDraft=Object.fromEntries(new FormData(bulkForm));
  if(event.target.matches('select[data-action="filterPickerLevel"]')){
    modal.pickerLevel=event.target.value;modal.pickerGrade="";render();return;
  }
  const phoneInput = event.target.closest("input[data-phone]");
  if (phoneInput) {
    phoneInput.value = formatPhone(phoneInput.value);
  }

  const draftCheckbox = event.target.closest("input[data-action='toggleDraftSelect']");
  if (draftCheckbox) {
    const id = draftCheckbox.dataset.id;
    draftCheckbox.checked ? selectedDraftIds.add(id) : selectedDraftIds.delete(id);
    render();
    return;
  }

  const importFile = event.target.closest("input[data-action='loadBackupFile']");
  if (importFile) {
    importBackupFile(importFile.files?.[0]);
    importFile.value = "";
    return;
  }

  const excelFile = event.target.closest("input[data-action='loadStudentExcelFile']");
  if (excelFile) {
    handleStudentExcelFile(excelFile.files?.[0]);
    excelFile.value = "";
    return;
  }

  const individualField = event.target.closest("[data-individual-field]");
  if (individualField) {
    individualField.dataset.dirty = "true";
  }

  const commonField = event.target.closest("[data-common-field]");
  if (commonField) {
    const field = commonField.dataset.commonField;
    document.querySelectorAll(`[data-individual-field="${field}"]`).forEach(input => {
      if (input.dataset.dirty === "true") return;
      input.value = commonField.value;
    });
  }

  const scheduleStudent = event.target.closest("select[data-action='pickScheduleStudent']");
  if (scheduleStudent) {
    modal.scheduleStudentId = scheduleStudent.value;
    render();
    return;
  }

  const quickDate = event.target.closest("input[data-action='selectQuickRecordDate']");
  if (quickDate) {
    modal.lessonDate = quickDate.value || todayIso();
    return;
  }

  const recordMaterial = event.target.closest("select[data-action='selectRecordMaterial']");
  if (recordMaterial) {
    const selectedOption = recordMaterial.selectedOptions[0];
    const units = curriculumUnits(selectedOption?.dataset.grade || "", selectedOption?.dataset.term || "");
    const unitSelect = recordMaterial.closest("form")?.querySelector("select[data-record-unit]");
    if (unitSelect) {
      unitSelect.replaceChildren(new Option("선택 안 함", ""), ...units.map(unit => new Option(unit.replace(/^\S+\s+/, ""), unit)));
    }
    return;
  }

  const adminSearch = event.target.closest("input[data-action='searchAdminStudent']");
  if (adminSearch) {
    if (event.isComposing || event.inputType === "insertCompositionText") return;
    adminStudentQuery = adminSearch.value.trim();
    clearTimeout(searchRenderTimer);
    searchRenderTimer = setTimeout(() => {
      render();
      const nextSearch = document.querySelector("input[data-action='searchAdminStudent']");
      if (nextSearch) {
        nextSearch.focus();
        nextSearch.setSelectionRange(nextSearch.value.length, nextSearch.value.length);
      }
    }, 450);
    return;
  }

  const adminGrade = event.target.closest("select[data-action='filterAdminStudentGrade']");
  if (adminGrade) {
    adminStudentGrade = adminGrade.value;
    render();
    return;
  }

  const adminSchool = event.target.closest("select[data-action='filterAdminStudentSchool']");
  if (adminSchool) {
    adminStudentSchool = adminSchool.value;
    render();
    return;
  }

  const statusSelect = event.target.closest("select[data-action='changeStudentStatus']");
  if (statusSelect) {
    changeStudentStatus(statusSelect.dataset.id, statusSelect.value);
    return;
  }

  const pickerSearch = event.target.closest("input[data-action='searchPickerStudent']");
  if (pickerSearch) {
    if (event.isComposing || event.inputType === "insertCompositionText") return;
    modal.pickerQuery = pickerSearch.value.trim();
    clearTimeout(searchRenderTimer);
    searchRenderTimer = setTimeout(() => {
      render();
      const nextSearch = document.querySelector("input[data-action='searchPickerStudent']");
      if (nextSearch) {
        nextSearch.focus();
        nextSearch.setSelectionRange(nextSearch.value.length, nextSearch.value.length);
      }
    }, 450);
    return;
  }

  const pickerGrade = event.target.closest("select[data-action='filterPickerGrade']");
  if (pickerGrade) {
    modal.pickerGrade = pickerGrade.value;
    render();
    return;
  }

  const pickerSchool = event.target.closest("select[data-action='filterPickerSchool']");
  if (pickerSchool) {
    modal.pickerSchool = pickerSchool.value;
    render();
    return;
  }

  const search = event.target.closest("input[data-action='searchStudent'], input[data-action='searchCalendarStudent']");
  if (!search) return;
  if (event.isComposing || event.inputType === "insertCompositionText") return;
  const searchAction = search.dataset.action;
  modal.query = search.value.trim();
  clearTimeout(searchRenderTimer);
  searchRenderTimer = setTimeout(() => {
    render();
    const nextSearch = document.querySelector(`input[data-action='${searchAction}']`);
    if (nextSearch) {
      nextSearch.focus();
      nextSearch.setSelectionRange(nextSearch.value.length, nextSearch.value.length);
    }
  }, 450);
}

async function handleAction(event) {
  const action = event.currentTarget.dataset.action;
  const idValue = event.currentTarget.dataset.id;
  if (action === "logout") {
    await logout();
    return;
  }
  if (action === "closeModal") modal = null;
  if (action === "toggleWideView") {
    wideView = !wideView;
    try { localStorage.setItem("eagle-wide-view", wideView ? "1" : "0"); } catch { /* ignore */ }
  }
  if (action === "filterAdminStudentStatusTab") adminStudentStatus = event.currentTarget.dataset.status;
  if (action === "toggleStudentTrash") trashExpanded = !trashExpanded;
  if (action === "softDeleteStudent") await softDeleteStudent(idValue);
  if (action === "restoreStudent") await changeStudentStatus(idValue, "재원");
  if (action === "deleteStudent") await deleteStudentPermanently(idValue);
  if (action === "searchAdminStudentGo") {
    clearTimeout(searchRenderTimer);
    const input = document.querySelector("input[data-action='searchAdminStudent']");
    adminStudentQuery = (input?.value || "").trim();
  }
  if (action === "selectVisibleMaterialStudents") {
    modal.materialStudentIds=[...new Set([...toList(modal.materialStudentIds),...studentPickerList(state.students.filter(s=>s.active)).map(s=>s.id)])];
  }
  if (action === "clearMaterialStudents") modal.materialStudentIds=[];
  if (action === "searchPickerStudentGo") {
    clearTimeout(searchRenderTimer);
    const input = document.querySelector("input[data-action='searchPickerStudent']");
    modal.pickerQuery = (input?.value || "").trim();
  }
  if (action === "selectAllPeriod") {
    toList(state.schedules)
      .filter(s => s.day === todayDay() && s.period === selectedPeriod && toList(s.teacherIds).includes(session.id))
      .forEach(s => selectedStudents.add(s.studentId));
  }
  if (action === "clearSelection") selectedStudents.clear();
  if (action === "openBulkRecord") modal = { type: "bulkRecord" };
  if (action === "openQuickRecord") { selectedStudents.clear(); modal = { type: "quickRecord", query: "", lessonDate: todayIso() }; }
  if (action === "openAiAssist") modal = { type: "aiAssist" };
  if (action === "pickQuickStudent") {
    selectedStudents.has(idValue) ? selectedStudents.delete(idValue) : selectedStudents.add(idValue);
  }
  if (action === "clearQuickSelection") selectedStudents.clear();
  if (action === "openQuickSelectedRecord" && selectedStudents.size) modal = { type: "bulkRecord", lessonDate: modal.lessonDate || todayIso() };
  if (action === "pickUnwrittenStudent") {
    selectedStudents.clear();
    selectedStudents.add(idValue);
    modal = { type: "bulkRecord", lessonDate: todayIso() };
  }
  if (action === "editRecord") modal = { type: "editRecord", recordId: idValue };
  if (action === "openStudentForm") modal = { type: "studentForm", scheduleSlots: [], siblingIds: [] };
  if (action === "editStudent") {
    const target = toList(state.students).find(s => s.id === idValue);
    const siblingIds = target?.familyId
      ? toList(state.students).filter(s => s.familyId === target.familyId && s.id !== idValue).map(s => s.id)
      : [];
    modal = { type: "editStudentForm", studentId: idValue, scheduleSlots: [], siblingIds };
  }
  if (action === "viewStudent" && canTeacher()) {
    modal = { type: "studentDetail", studentId: idValue };
    if(!academy.isReady())academy.load().then(()=>{ if(modal?.type==="studentDetail" && modal.studentId===idValue)render(); });
  }
  if (action === "openTeacherForm") modal = { type: "teacherForm" };
  if (action === "editTeacher") modal = { type: "editTeacherForm", teacherId: idValue };
  if (action === "openPeriodManager") modal = { type: "periodManager" };
  if (action === "openPeriodForm") modal = { type: "periodForm" };
  if (action === "editPeriod") modal = { type: "editPeriodForm", periodId: idValue };
  if (action === "openScheduleForm") modal = { type: "scheduleForm", scheduleSlots: [], scheduleStudentIds: [] };
  if (action === "openBulkMaterialForm") modal = { type: "bulkMaterialForm", materialStudentIds: [] };
  if (action === "confirmStudentImport") {
    const rows = toList(modal.rows).filter(r => r.ok).map(r => r.data);
    modal = null;
    await importStudentsFromRows(rows);
  }
  if (action === "openNotice" && canAdmin()) modal = { type: "noticeForm", noticeId: idValue };
  if (action === "openAcademicEventForm") modal = { type: "academicEventForm" };
  if (action === "deleteAcademicEvent") await deleteAcademicEvent(idValue);
  if (action === "moveCalendarMonth") calendarMonth = moveMonth(calendarMonth, Number(event.currentTarget.dataset.delta));
  if (action === "goCalendarToday") calendarMonth = todayIso().slice(0, 7);
  if (action === "openCalendarDay") {
    if (canTeacher()) selectedStudents.clear();
    modal = { type: "calendarDay", date: event.currentTarget.dataset.date, studentId: event.currentTarget.dataset.studentId || "", query: "" };
  }
  if (action === "pickCalendarPeriod") {
    modal.calendarPeriod = event.currentTarget.dataset.calPeriod;
  }
  if (action === "pickCalendarStudent") {
    selectedStudents.has(idValue) ? selectedStudents.delete(idValue) : selectedStudents.add(idValue);
  }
  if (action === "selectCalendarScheduled") {
    String(event.currentTarget.dataset.ids || "").split(",").filter(Boolean).forEach(studentId => selectedStudents.add(studentId));
  }
  if (action === "openCalendarRecord" && selectedStudents.size) {
    // 지난 날짜의 학생을 골라 기록을 시작할 때는, 그 날짜에서 고른 교시를
    // 그대로 기록에 반영해야 합니다(안 그러면 다른 화면에서 마지막으로 보고
    // 있던 교시가 엉뚱하게 저장됨).
    if (modal.calendarPeriod) selectedPeriod = modal.calendarPeriod;
    modal = { type: "bulkRecord", lessonDate: modal.date };
  }
  if (action === "editSchedule") modal = { type: "editScheduleForm", scheduleId: idValue };
  if (action === "pickScheduleDay") modal.scheduleDay = event.currentTarget.dataset.value;
  if (action === "pickSchedulePeriod") modal.schedulePeriod = event.currentTarget.dataset.value;
  if (action === "pickScheduleSlot") {
    const day = event.currentTarget.dataset.day;
    const period = event.currentTarget.dataset.periodName;
    const slots = toList(modal.scheduleSlots);
    const exists = slots.some(slot => slot.day === day && slot.period === period);
    modal.scheduleSlots = exists
      ? slots.filter(slot => !(slot.day === day && slot.period === period))
      : [...slots, { day, period }];
  }
  if (action === "pickEditScheduleSlot") {
    const schedule = toList(state.schedules).find(item => item.id === modal.scheduleId);
    if (schedule) {
      schedule.day = event.currentTarget.dataset.day;
      schedule.period = event.currentTarget.dataset.periodName;
    }
  }
  if (action === "confirmRecord") await confirmRecord(idValue);
  if (action === "confirmAssignment") await confirmAssignment(idValue);
  if (action === "confirmCommentTeacher") await confirmCommentTeacher(idValue);
  if (action === "confirmCommentAdmin") await confirmCommentAdmin(idValue);
  if (action === "toggleKeyword") await toggleKeyword(idValue, event.currentTarget.dataset.keyword);
  if (action === "selectSiblingStudent") activeStudentId = idValue;
  if (action === "moveStudentDate") {
    const records = toList(state.records).filter(r => toList(r.studentIds).includes(currentStudentId()) && !r.hidden);
    studentViewDate = moveToRecordDate(records, Number(event.currentTarget.dataset.days || 0));
  }
  if (action === "goToday") studentViewDate = todayIso();
  if (action === "toggleRecordHidden") await toggleRecordHidden(idValue);
  if (action === "publishRecord") await publishRecords([idValue]);
  if (action === "publishSelectedDrafts") await publishRecords(Array.from(selectedDraftIds));
  if (action === "selectAllDrafts") selectedDraftIds = new Set(draftRecords().map(r => r.id));
  if (action === "clearDraftSelection") selectedDraftIds.clear();
  if (action === "resetPassword") await resetPassword(idValue);
  if (action === "resetAllStudentPasswords") await resetAllStudentPasswords();
  if (action === "cancelStudentPasswordReset") studentPasswordReset.armed = false;
  if (action === "toggleTeacher") await toggleActive("teachers", idValue);
  if (action === "togglePeriod") await toggleActive("periods", idValue);
  if (action === "movePeriodUp") await movePeriod(idValue, -1);
  if (action === "movePeriodDown") await movePeriod(idValue, 1);
  if (action === "sortPeriodsByTime") await sortPeriodsByTime();
  if (action === "deletePeriod") await deletePeriod(idValue);
  if (action === "deleteSchedule") await deleteSchedule(idValue);
  render();
}

function exportData() {
  const payload = {
    app: "eagle-math-app",
    exportedAt: new Date().toISOString(),
    version: 2,
    state: JSON.parse(JSON.stringify(state))
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `eagle-math-backup-${todayIso()}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function importBackupFile(file) {
  if (!file) return;
  showMessage("이제 데이터는 서버(Supabase)에 저장됩니다. JSON 파일로 직접 복원하는 기능은 더 이상 지원하지 않아요. 복원이 필요하면 관리자에게 문의해주세요.");
}

// 엑셀(.xlsx/.xls/.csv)로 학생을 한 번에 여러 명 등록하는 기능. 무거운 파싱 라이브러리는
// 이 기능을 실제로 쓸 때만(관리자가 파일을 고를 때) 불러옵니다 — 다른 사용자는 이 코드를
// 아예 안 받아도 되니까요.
const STUDENT_EXCEL_HEADERS = ["이름", "생일4자리", "학년", "학교명", "학생휴대폰", "학부모휴대폰", "관계", "학부모성함", "아이디", "비밀번호"];

async function handleStudentExcelFile(file) {
  if (!file) return;
  // 주의: 여기서 showMessage()(= window.alert)를 쓰면 안 됩니다. alert는 사용자가
  // 직접 닫기 전까지 페이지 전체(화면 렌더링 포함)를 멈춰버려서, 파싱이 끝나도
  // 미리보기 모달이 안 열린 것처럼 보이는 버그가 있었습니다.
  try {
    const XLSX = await import("https://esm.sh/xlsx@0.18.5");
    const buffer = new Uint8Array(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "array" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
    if (!rawRows.length) {
      showMessage("엑셀에서 읽을 데이터가 없어요. 첫 줄이 헤더(이름, 학부모휴대폰 등)인지 확인해주세요.");
      return;
    }
    const rows = rawRows.map(parseStudentExcelRow);
    modal = { type: "studentImport", rows };
    render();
  } catch (err) {
    showMessage(`엑셀 파일을 읽지 못했어요: ${err instanceof Error ? err.message : String(err)}`);
  }
}

function parseStudentExcelRow(raw) {
  const get = (key) => String(raw[key] ?? "").trim();
  const name = get("이름");
  const parentPhoneRaw = get("학부모휴대폰");
  const parentPhone = parentPhoneRaw ? formatPhone(parentPhoneRaw) : "";
  const studentPhoneRaw = get("학생휴대폰");
  const studentPhone = studentPhoneRaw ? formatPhone(studentPhoneRaw) : "";

  const data = {
    name,
    birthday4: get("생일4자리"),
    schoolYear: get("학년"),
    schoolName: get("학교명"),
    studentPhone,
    parentPhone,
    parentRelation: get("관계"),
    parentName: get("학부모성함"),
    loginId: get("아이디"),
    password: get("비밀번호")
  };

  if (!name) return { ok: false, reason: "이름이 없어요", data };
  if (parentPhoneRaw && !isValidPhone(parentPhone)) return { ok: false, reason: "학부모휴대폰이 010-0000-0000 형식이 아니에요", data };
  if (studentPhoneRaw && !isValidPhone(studentPhone)) return { ok: false, reason: "학생휴대폰 형식이 잘못됐어요", data };
  return { ok: true, reason: "", data };
}

function renderStudentImportModal() {
  const rows = toList(modal.rows);
  const validCount = rows.filter(r => r.ok).length;
  return `
    <div class="stack">
      <div class="between"><h2 class="section-title">엑셀로 학생 일괄 등록</h2><button type="button" data-action="closeModal">닫기</button></div>
      <div class="muted small">
        헤더 예시: ${STUDENT_EXCEL_HEADERS.join(", ")} (이름·학부모휴대폰만 필수, 나머지는 비워도 됩니다)
      </div>
      <div class="muted small">${rows.length}행 중 <strong>${validCount}명 등록 가능</strong>${rows.length - validCount ? `, ${rows.length - validCount}행은 오류로 제외됩니다` : ""}</div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>이름</th><th>학부모휴대폰</th><th>상태</th></tr></thead>
          <tbody>${rows.map(r => `
            <tr>
              <td>${escapeHtml(r.data.name || "-")}</td>
              <td>${escapeHtml(r.data.parentPhone || "-")}</td>
              <td>${r.ok ? `<span class="badge good">등록 가능</span>` : `<span class="badge bad">${escapeHtml(r.reason)}</span>`}</td>
            </tr>
          `).join("")}</tbody>
        </table>
      </div>
      <div class="form-actions">
        <button type="button" data-action="closeModal">취소</button>
        <button type="button" class="primary" data-action="confirmStudentImport" ${validCount ? "" : "disabled"}>${validCount}명 등록 시작</button>
      </div>
    </div>
  `;
}

async function importStudentsFromRows(rows) {
  // 임의 숫자를 붙이지 않고, 이번 가져오기 안에서도 아이디 중복을 안내합니다.
  const usedLoginIds = new Set([
    ...toList(state.students).map(s => s.loginId),
    ...toList(state.teachers).map(t => t.loginId)
  ]);
  let success = 0;
  const failures = [];
  for (const row of rows) {
    const base = studentLoginIdBase(row.name, row.schoolYear);
    let loginId = row.loginId || base;
    if (usedLoginIds.has(loginId)) {
      failures.push(`${row.name}: 아이디 중복 — 학년 또는 로그인 아이디를 확인해주세요.`);
      continue;
    }
    usedLoginIds.add(loginId);
    const { error } = await invokeAdmin("admin-create-user", {
      role: "student", name: row.name, loginId, password: row.password || "",
      birthday4: row.birthday4 || "", schoolYear: row.schoolYear || "", schoolName: row.schoolName || "",
      studentPhone: row.studentPhone || "", parentPhone: row.parentPhone,
      parentName: row.parentName || "", parentRelation: row.parentRelation || "", studyPlans: []
    });
    if (error) failures.push(`${row.name}: ${error}`);
    else success++;
  }
  await loadAllData();
  const summary = [`${success}명 등록 완료`];
  if (failures.length) summary.push(`실패 ${failures.length}건:\n${failures.join("\n")}`);
  // 여기서 showMessage()(= window.alert)를 쓰면 수백 명을 등록할 때 마지막에 화면이
  // 멈춰버립니다(관리자가 직접 닫기 전까지). 대신 콘솔에 기록하고, 실패 건은
  // window.__lastImportFailures로도 남겨서 필요하면 나중에 확인할 수 있게 합니다.
  window.__lastImportFailures = failures;
  console.info("[학생 일괄 등록 결과]", summary.join("\n\n"));
}

async function handleForm(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  if (["student", "studentEdit", "teacher", "teacherEdit"].includes(form.dataset.form)
      && data.password?.trim() && data.password.trim().length < 4) {
    showMessage("비밀번호는 4자리 이상으로 입력해주세요.");
    return;
  }
  let result;
  if (form.dataset.form === "record") result = await saveRecord(form.dataset.mode, data);
  else if (form.dataset.form === "student") result = await addStudent(form, data);
  else if (form.dataset.form === "studentEdit") result = await updateStudent(form, data);
  else if (form.dataset.form === "teacher") result = await addTeacher(data);
  else if (form.dataset.form === "teacherEdit") result = await updateTeacher(data);
  else if (form.dataset.form === "period") result = await addPeriod(data);
  else if (form.dataset.form === "periodEdit") result = await updatePeriod(data);
  else if (form.dataset.form === "schedule") result = await addSchedule(form);
  else if (form.dataset.form === "scheduleEdit") result = await updateSchedule(form);
  else if (form.dataset.form === "bulkMaterial") result = await applyBulkMaterial(data);
  else if (form.dataset.form === "notice") result = await saveNotice(data);
  else if (form.dataset.form === "academicEvent") result = await addAcademicEvent(data);
  else if (form.dataset.form === "changePassword") result = await changePassword(data);
  else if (form.dataset.form === "addComment") result = await addComment(form, data);
  else if (form.dataset.form === "quickStudent") result = await addStudentQuick(data);
  if (result === false) return;
  modal = null;
  render();
}

async function addStudyPlanIfMissing(studentId, material) {
  const student = toList(state.students).find(s => s.id === studentId);
  if (!student) return;
  if (toList(student.studyPlans).some(plan => plan.material === material)) return;
  const nextPlans = [...toList(student.studyPlans), { material, grade: student.schoolYear || "", term: "1학기" }];
  await supabase.from("students").update({ study_plans: nextPlans }).eq("id", studentId);
}

async function saveRecord(mode, data) {
  // Check before material/plan writes as well as the record itself. Keep the
  // modal intact on expired, revoked, or cross-tab-switched sessions.
  try {
    const authProblem = await verifyRecordWriter(supabase, session?.id);
    if (authProblem) { showMessage(authProblem); return false; }
  } catch {
    showMessage('서버 연결을 확인하지 못했습니다. 작성 내용은 유지됩니다. 잠시 후 다시 저장해주세요.');
    return false;
  }
  const material = data.materialCustom?.trim() || data.material?.trim() || "";
  const unit = data.unit?.trim() || "";
  delete data.materialCustom;
  if (material) await supabase.from("materials").upsert({ name: material }, { onConflict: "name", ignoreDuplicates: true });
  if (unit) await supabase.from("units").upsert({ name: unit }, { onConflict: "name", ignoreDuplicates: true });

  if (mode === "edit") {
    const record = toList(state.records).find(r => r.id === modal.recordId);
    if (!record) return false;
    const payload = {
      lesson_date: data.lessonDate, period: data.period, lesson_type: data.lessonType,
      attendance: data.attendance, homework: data.homework, focus: data.focus || null,
      material: material || null, unit: unit || null,
      content: data.content || null, assignment: data.assignment || null,
      parent_message: data.parentMessage || null, student_message: data.studentMessage || null,
      keywords: data.keywords || null, test_name: data.testName || null, next_plan: data.nextPlan || null,
      version: record.version + 1
    };
    const { error } = await supabase.from("lesson_records").update(payload).eq("id", record.id);
    if (error) { showMessage(`기록 저장 실패: ${error.message}`); return false; }
    await supabase.from("record_confirmations").delete().eq("record_id", record.id);
    if (material) await addStudyPlanIfMissing(record.studentIds[0], material);
    await loadAllData();
    return;
  }

  const studentIds = Array.from(selectedStudents);
  if (!studentIds.length) return false;
  // 같은 학생을 같은 날짜·교시로 다시 선택해서 저장할 때(예: 공통 내용을 먼저
  // 저장해두고 나중에 이어서 쓰는 경우) 새 기록을 또 만들지 않고, 그 학생의
  // 기존 기록을 찾아 업데이트합니다. 안 그러면 같은 수업이 중복으로 쌓입니다.
  const existingByStudent = new Map();
  toList(state.records)
    .filter(r => !r.hidden && r.lessonDate === data.lessonDate && r.period === data.period && toList(r.studentIds).some(id => studentIds.includes(id)))
    .forEach(r => toList(r.studentIds).forEach(id => { if (studentIds.includes(id)) existingByStudent.set(id, r); }));

  const fieldsFor = (studentId) => ({
    lesson_date: data.lessonDate, period: data.period, lesson_type: data.lessonType,
    attendance: data[`attendance_${studentId}`] || data.attendance,
    homework: data[`homework_${studentId}`] || data.homework,
    focus: (data[`focus_${studentId}`] ?? data.focus) || null,
    material: material || null, unit: unit || null,
    content: data[`content_${studentId}`] ?? data.content ?? null,
    assignment: data[`assignment_${studentId}`] ?? data.assignment ?? null,
    parent_message: data[`parentMessage_${studentId}`] ?? data.parentMessage ?? null,
    student_message: data[`studentMessage_${studentId}`] ?? data.studentMessage ?? null,
    keywords: data[`keywords_${studentId}`] ?? data.keywords ?? null,
    test_name: data[`testName_${studentId}`] ?? data.testName ?? null,
    next_plan: data[`nextPlan_${studentId}`] ?? data.nextPlan ?? null
  });

  const groupId = crypto.randomUUID();
  const insertRows = [];
  const updates = [];
  for (const studentId of studentIds) {
    const existing = existingByStudent.get(studentId);
    if (existing) {
      updates.push({ id: existing.id, payload: { ...fieldsFor(studentId), version: existing.version + 1 } });
    } else {
      insertRows.push({ group_id: groupId, student_id: studentId, ...fieldsFor(studentId) });
    }
  }
  if (insertRows.length) {
    const { error } = await supabase.from("lesson_records").insert(insertRows);
    if (error) { showMessage(`기록 저장 실패: ${error.message}`); return false; }
  }
  for (const update of updates) {
    const { error } = await supabase.from("lesson_records").update(update.payload).eq("id", update.id);
    if (error) { showMessage(`기록 저장 실패: ${error.message}`); return false; }
    await supabase.from("record_confirmations").delete().eq("record_id", update.id);
  }
  if (material) {
    for (const studentId of studentIds) await addStudyPlanIfMissing(studentId, material);
  }
  selectedStudents.clear();
  await loadAllData();
}

// teacherIds는 이제 <select multiple>이 아니라 클릭형 버튼 + 숨김 input(JSON
// 배열)이라(teacherPickerHtml 참고), selectedOptions 대신 이렇게 읽습니다.
function readTeacherIds(form) {
  try { return JSON.parse(form.elements.teacherIds?.value || "[]"); } catch { return []; }
}

function readStudentScheduleForm(form) {
  let slots = [];
  try { slots = JSON.parse(new FormData(form).get("slots") || "[]"); } catch { slots = []; }
  const teacherIds = readTeacherIds(form);
  if (slots.length && !teacherIds.length) {
    showMessage("시간표를 선택했다면 담당 선생님도 선택해주세요.");
    return null;
  }
  return { slots, teacherIds };
}

function readSiblingIds(form) {
  try { return JSON.parse(new FormData(form).get("siblingIds") || "[]"); } catch { return []; }
}

// 형제/자매 계정을 서로 연결합니다. 이미 다른 형제와 묶여 있던 학생이 섞여
// 있으면 새로 만들지 않고 그 family_id를 그대로 재사용해서 기존 연결을
// 끊지 않습니다. 형제를 하나도 안 골랐으면 이 학생만 그룹에서 빠지고,
// 나머지 형제들끼리의 연결은 그대로 둡니다.
async function applyFamilySiblingLinks(studentId, siblingIds) {
  const uniqueSiblingIds = [...new Set(toList(siblingIds))].filter(id => id && id !== studentId);
  if (!uniqueSiblingIds.length) {
    const { error } = await supabase.from("students").update({ family_id: null }).eq("id", studentId);
    if (error) showMessage(`형제/자매 연결 해제 실패: ${error.message}`);
    return;
  }
  const groupIds = [studentId, ...uniqueSiblingIds];
  const existingFamilyId = groupIds
    .map(id => toList(state.students).find(s => s.id === id)?.familyId)
    .find(Boolean);
  const familyId = existingFamilyId || crypto.randomUUID();
  const { error } = await supabase.from("students").update({ family_id: familyId }).in("id", groupIds);
  if (error) showMessage(`형제/자매 연결 실패: ${error.message}`);
}

function readStudentPlans(form) {
  const plans = [];
  let missingGrade = false;
  form.querySelectorAll("[data-material-row]").forEach(row => {
    const material = row.querySelector("input[name^='material_']")?.value.trim() || "";
    if (!material) return;
    const selects = row.querySelectorAll("select");
    const grade = selects[0]?.value || "";
    const term = selects[1]?.value || "1학기";
    if (!grade) { missingGrade = true; return; }
    plans.push({ material, grade, term });
  });
  if (missingGrade) {
    showMessage("입력한 교재마다 학년을 지정해주세요.");
    return null;
  }
  return plans;
}

async function syncStudentSchedules(studentId, scheduleData) {
  await supabase.from("schedules").delete().eq("student_id", studentId);
  if (scheduleData.slots.length) {
    const rows = scheduleData.slots.map(slot => ({
      student_id: studentId, day: slot.day, period: slot.period,
      lesson_type: "정규", teacher_ids: scheduleData.teacherIds
    }));
    await supabase.from("schedules").insert(rows);
  }
}

// 기본 아이디는 이름. 지정된 동명이인은 초1~고3을 1~12로 구분합니다.
function studentLoginIdBase(name, schoolYear) {
  const cleanName = name.trim();
  const grade = (schoolYear || "").match(/^(초|중|고)([1-6])$/);
  if (["김하준", "김민준", "이다연"].includes(cleanName) && grade) {
    return `${cleanName}${Number(grade[2]) + ({ 초: 0, 중: 6, 고: 9 })[grade[1]]}`;
  }
  return cleanName;
}

function validateStudentPhones(data) {
  const parentPhoneRaw = data.parentPhone?.trim() ? formatPhone(data.parentPhone) : "";
  if (parentPhoneRaw && !isValidPhone(parentPhoneRaw)) {
    showMessage("학부모 휴대폰은 010-0000-0000 형식으로 입력해주세요.");
    return null;
  }
  const studentPhone = data.studentPhone?.trim() ? formatPhone(data.studentPhone) : "";
  if (studentPhone && !isValidPhone(studentPhone)) {
    showMessage("학생 휴대폰은 010-0000-0000 형식으로 입력해주세요.");
    return null;
  }
  const parent2Phone = data.parent2Phone?.trim() ? formatPhone(data.parent2Phone) : "";
  if (parent2Phone && !isValidPhone(parent2Phone)) {
    showMessage("연락처 2 휴대폰은 010-0000-0000 형식으로 입력해주세요.");
    return null;
  }
  return { parentPhone: parentPhoneRaw, studentPhone, parent2Phone };
}

// 이름(+학년)만으로 바로 학생 계정을 만듭니다. 시간표/교재/형제 연결/연락처는
// 비워두고, 나중에 "수정"에서 채우면 됩니다. 초기 비밀번호는 1234.
async function addStudentQuick(data) {
  const name = (data.name || "").trim();
  if (!name) { showMessage("이름을 입력해주세요."); return false; }
  const base = studentLoginIdBase(name, data.schoolYear);
  let loginId = base;
  if (toList(state.students).some(s => s.loginId === loginId) || toList(state.teachers).some(t => t.loginId === loginId)) {
    showMessage("같은 아이디가 있습니다. 학생 등록에서 학년을 확인하거나 구분할 아이디를 입력해주세요.");
    return false;
  }
  const { error } = await invokeAdmin("admin-create-user", {
    role: "student", name, loginId, schoolYear: data.schoolYear?.trim() || "", studyPlans: []
  });
  if (error) { showMessage(`빠른 등록 실패: ${error}`); return false; }
  await loadAllData();
}

async function addStudent(form, data) {
  const scheduleData = readStudentScheduleForm(form);
  if (!scheduleData) return false;
  const studyPlans = readStudentPlans(form);
  if (!studyPlans) return false;
  const phones = validateStudentPhones(data);
  if (!phones) return false;
  const base = studentLoginIdBase(data.name.trim(), data.schoolYear);
  // 휴원/퇴원 처리된 학생과 이름·학부모전화가 같으면 새 계정을 또 만들지 않고
  // 그 학생을 재원으로 되돌리도록 안내합니다. 그래야 예전 학습기록이 새
  // 계정과 분리되지 않고 그대로 이어집니다.
  const rejoiningStudent = toList(state.students).find(s => s.status !== "재원" && s.name === data.name.trim() && phones.parentPhone && s.parentPhone === phones.parentPhone);
  if (rejoiningStudent) {
    showMessage(`이름·학부모전화가 같은 "${rejoiningStudent.status}" 상태 학생이 이미 있어요(${rejoiningStudent.name}). 새로 등록하면 예전 학습기록이 분리되니, 학생 목록에서 이 학생의 상태를 "재원"으로 바꿔서 재등록해주세요.`);
    return false;
  }
  let loginId = data.loginId?.trim() || base;
  if (toList(state.students).some(s => s.loginId === loginId) || toList(state.teachers).some(t => t.loginId === loginId)) {
    showMessage("같은 아이디가 있습니다. 학생 등록에서 학년을 확인하거나 구분할 아이디를 입력해주세요.");
    return false;
  }
  const { data: created, error } = await invokeAdmin("admin-create-user", {
    role: "student", name: data.name.trim(), loginId,
    password: data.password?.trim() || "", birthday4: data.birthday4?.trim() || "",
    schoolYear: data.schoolYear?.trim() || "", schoolName: data.schoolName?.trim() || "",
    studentPhone: phones.studentPhone, parentPhone: phones.parentPhone,
    parentName: data.parentName?.trim() || "", parentRelation: data.parentRelation?.trim() || "",
    studyPlans
  });
  if (error) { showMessage(`학생 등록 실패: ${error}`); return false; }
  // 연락처 2와 최초 등록일은 등록 후 바로 저장
  if (phones.parent2Phone || data.parent2Name?.trim() || data.parent2Relation?.trim() || data.enrolledOn) {
    await supabase.from("students").update({
      parent2_phone: phones.parent2Phone || null, parent2_name: data.parent2Name?.trim() || null,
      parent2_relation: data.parent2Relation?.trim() || null, enrolled_on: data.enrolledOn || null
    }).eq("id", created.id);
  }
  await syncStudentSchedules(created.id, scheduleData);
  await applyFamilySiblingLinks(created.id, readSiblingIds(form));
  await loadAllData();
}

// 연락처 입력 칸 (관계는 모/부 또는 할머니·누나 등 직접 입력)
function contactFields(n, relation, name, phone) {
  const k = n === 1 ? "parent" : "parent2";
  return `<fieldset class="contact-fields"><legend>연락처 ${n}</legend><div class="grid three">
    <label>관계<input name="${k}Relation" list="contactRelations" maxlength="10" placeholder="모 / 부 / 할머니" value="${escapeHtml(relation || "")}" /></label>
    <label>성함<input name="${k}Name" maxlength="30" value="${escapeHtml(name || "")}" /></label>
    <label>휴대폰<input name="${k}Phone" data-phone inputmode="numeric" maxlength="13" placeholder="010-0000-0000" value="${escapeHtml(phone || "")}" /></label>
  </div></fieldset>`;
}
function contactLine(relation, name, phone) {
  if (!phone && !name) return "";
  const who = [relation, name].filter(Boolean).join(" ");
  return `<div class="contact-line"><span>${escapeHtml(who || "연락처")}</span>${phone ? `<a href="tel:${escapeHtml(phone.replace(/\D/g, ""))}">${escapeHtml(phone)}</a>` : ""}</div>`;
}

async function updateStudent(form, data) {
  const scheduleData = readStudentScheduleForm(form);
  if (!scheduleData) return false;
  const studyPlans = readStudentPlans(form);
  if (!studyPlans) return false;
  const student = toList(state.students).find(item => item.id === data.id);
  if (!student) return false;
  const phones = validateStudentPhones(data);
  if (!phones) return false;
  const loginId = data.loginId?.trim() || studentLoginIdBase(data.name.trim(), data.schoolYear);
  const duplicate = toList(state.students).some(item => item.id !== student.id && item.loginId === loginId)
    || toList(state.teachers).some(item => item.loginId === loginId);
  if (duplicate) {
    showMessage("이미 사용 중인 로그인 아이디입니다.");
    return false;
  }
  const { error: profileError } = await supabase.from("profiles").update({
    name: data.name.trim(), login_id: loginId
  }).eq("id", student.id);
  if (profileError) { showMessage(`학생 정보 저장 실패: ${profileError.message}`); return false; }
  const { error: studentError } = await supabase.from("students").update({
    birthday4: data.birthday4?.trim() || null, school_year: data.schoolYear?.trim() || "", study_plans: studyPlans,
    school_name: data.schoolName?.trim() || null, student_phone: phones.studentPhone || null,
    parent_phone: phones.parentPhone || null, parent_name: data.parentName?.trim() || null,
    parent_relation: data.parentRelation?.trim() || null,
    parent2_phone: phones.parent2Phone || null, parent2_name: data.parent2Name?.trim() || null,
    parent2_relation: data.parent2Relation?.trim() || null, enrolled_on: data.enrolledOn || null
  }).eq("id", student.id);
  if (studentError) { showMessage(`학생 정보 저장 실패: ${studentError.message}`); return false; }
  if (data.password?.trim()) {
    const { error: pwError } = await invokeAdmin("admin-reset-password", { userId: student.id, newPassword: data.password.trim() });
    if (pwError) { showMessage(`비밀번호 변경 실패: ${pwError}`); return false; }
  }
  await syncStudentSchedules(student.id, scheduleData);
  await applyFamilySiblingLinks(student.id, readSiblingIds(form));
  await loadAllData();
}

async function addAcademicEvent(data) {
  if (data.endDate < data.startDate) {
    showMessage("종료일은 시작일보다 빠를 수 없습니다.");
    return false;
  }
  const { error } = await supabase.from("academic_events").insert({
    title: data.title.trim(), start_date: data.startDate, end_date: data.endDate,
    type: data.type, visibility: data.visibility, note: data.note?.trim() || null
  });
  if (error) { showMessage(`학사일정 등록 실패: ${error.message}`); return false; }
  await loadAllData();
}

async function deleteAcademicEvent(eventId) {
  if (!canAdmin()) return;
  const { error } = await supabase.from("academic_events").delete().eq("id", eventId);
  if (error) showMessage(`삭제 실패: ${error.message}`);
  await loadAllData();
}

async function addTeacher(data) {
  const loginId = data.loginId.trim();
  const phone = formatPhone(data.phone);
  if (!isValidPhone(phone)) {
    showMessage("전화번호는 010-0000-0000 형식으로 입력해주세요.");
    return false;
  }
  if (toList(state.teachers).some(t => t.loginId === loginId) || toList(state.students).some(s => s.loginId === loginId)) {
    showMessage("이미 사용 중인 로그인 아이디입니다.");
    return false;
  }
  const { error } = await invokeAdmin("admin-create-user", {
    role: data.role, name: data.name.trim(), loginId, phone, password: data.password?.trim() || ""
  });
  if (error) { showMessage(`강사 등록 실패: ${error}`); return false; }
  await loadAllData();
}

async function updateTeacher(data) {
  const teacher = toList(state.teachers).find(item => item.id === data.id);
  if (!teacher) return false;
  const loginId = data.loginId.trim();
  const phone = formatPhone(data.phone);
  if (!isValidPhone(phone)) {
    showMessage("전화번호는 010-0000-0000 형식으로 입력해주세요.");
    return false;
  }
  const duplicate = toList(state.teachers).some(item => item.id !== teacher.id && item.loginId === loginId)
    || toList(state.students).some(item => item.loginId === loginId);
  if (duplicate) {
    showMessage("이미 사용 중인 로그인 아이디입니다.");
    return false;
  }
  const { error } = await supabase.from("profiles").update({
    name: data.name.trim(), login_id: loginId, phone, role: data.role
  }).eq("id", teacher.id);
  if (error) { showMessage(`강사 정보 저장 실패: ${error.message}`); return false; }
  if (data.password?.trim()) {
    const { error: pwError } = await invokeAdmin("admin-reset-password", { userId: teacher.id, newPassword: data.password.trim() });
    if (pwError) { showMessage(`비밀번호 변경 실패: ${pwError}`); return false; }
  }
  await loadAllData();
}

// 시작-종료 시간으로 교시 이름을 자동 생성합니다 (예: "13:00"+"13:50" -> "1300-1350").
function periodNameFromTimes(startTime, endTime) {
  return `${startTime.replace(":", "")}-${endTime.replace(":", "")}`;
}

async function addPeriod(data) {
  const startTime = data.startTime?.trim();
  const endTime = data.endTime?.trim();
  if (!startTime || !endTime) { showMessage("시작 시간과 종료 시간을 모두 입력해주세요."); return false; }
  const name = periodNameFromTimes(startTime, endTime);
  if (toList(state.periods).some(period => period.name === name)) {
    showMessage("이미 등록된 시간대입니다.");
    return false;
  }
  const { error } = await supabase.from("periods").insert({
    name, start_time: startTime, end_time: endTime, order: state.periods.length
  });
  if (error) { showMessage(`교시 등록 실패: ${error.message}`); return false; }
  await loadAllData();
  await persistPeriodOrder(computeTimeSortedOrder(state.periods));
  await loadAllData();
}

async function updatePeriod(data) {
  const period = toList(state.periods).find(p => p.id === data.id);
  if (!period) return false;
  const startTime = data.startTime?.trim();
  const endTime = data.endTime?.trim();
  if (!startTime || !endTime) { showMessage("시작 시간과 종료 시간을 모두 입력해주세요."); return false; }
  const name = periodNameFromTimes(startTime, endTime);
  const duplicate = toList(state.periods).some(p => p.id !== data.id && p.name === name);
  if (duplicate) { showMessage("이미 등록된 시간대입니다."); return false; }
  const { error } = await supabase.from("periods").update({
    name, start_time: startTime, end_time: endTime
  }).eq("id", data.id);
  if (error) { showMessage(`교시 수정 실패: ${error.message}`); return false; }
  // 이름이 바뀌면, 그 이름을 텍스트로 물고 있는 기존 시간표/수업기록도 같이 바꿔줘야
  // 배정된 시간표가 유령처럼 남는 걸 막을 수 있어요.
  if (name !== period.name) {
    await supabase.from("schedules").update({ period: name }).eq("period", period.name);
    await supabase.from("lesson_records").update({ period: name }).eq("period", period.name);
  }
  await loadAllData();
}

async function addSchedule(form) {
  const fd = new FormData(form);
  const teacherIds = readTeacherIds(form);
  if (!teacherIds.length) {
    showMessage("담당 강사를 한 명 이상 선택해주세요.");
    return false;
  }
  let studentIds = [];
  try {
    studentIds = JSON.parse(fd.get("studentIds") || "[]");
  } catch {
    studentIds = [];
  }
  if (!studentIds.length) {
    showMessage("배정할 학생을 선택해주세요.");
    return false;
  }
  let slots = [];
  try {
    slots = JSON.parse(fd.get("slots") || "[]");
  } catch {
    slots = [];
  }
  if (!slots.length) {
    showMessage("배정할 요일/교시를 선택해주세요.");
    return false;
  }
  const rows = [];
  studentIds.forEach(studentId => {
    slots.forEach(slot => {
      rows.push({ student_id: studentId, day: slot.day, period: slot.period, lesson_type: fd.get("lessonType"), teacher_ids: teacherIds });
    });
  });
  const { error } = await supabase.from("schedules").insert(rows);
  if (error) { showMessage(`시간표 배정 실패: ${error.message}`); return false; }
  modal.scheduleStudentIds = studentIds;
  await loadAllData();
}

async function updateSchedule(form) {
  const fd = new FormData(form);
  const schedule = toList(state.schedules).find(item => item.id === fd.get("id"));
  if (!schedule) return false;
  const teacherIds = readTeacherIds(form);
  if (!teacherIds.length) {
    showMessage("담당 강사를 한 명 이상 선택해주세요.");
    return false;
  }
  const { error } = await supabase.from("schedules").update({
    day: fd.get("day"), period: fd.get("period"), lesson_type: fd.get("lessonType"), teacher_ids: teacherIds
  }).eq("id", schedule.id);
  if (error) { showMessage(`시간표 수정 실패: ${error.message}`); return false; }
  await loadAllData();
}

async function applyBulkMaterial(data) {
  let studentIds = [];
  try { studentIds = JSON.parse(data.studentIds || "[]"); } catch { studentIds = []; }
  if (!studentIds.length) { showMessage("학생을 선택해주세요."); return false; }
  const material = data.materialCustom?.trim() || data.material?.trim() || "";
  if (!material) { showMessage("교재를 선택하거나 입력해주세요."); return false; }
  const grade = data.grade?.trim() || "";
  if (!grade) { showMessage("학년을 선택해주세요."); return false; }
  const term = data.term?.trim() || "1학기";

  await supabase.from("materials").upsert({ name: material }, { onConflict: "name", ignoreDuplicates: true });

  for (const studentId of studentIds) {
    const student = toList(state.students).find(s => s.id === studentId);
    if (!student) continue;
    // 같은 교재라도 학년·학기가 다르면 별개 배정으로 취급합니다(같은 교재를
    // 여러 학기에 걸쳐 배정하거나, 5권 넘게 배정하는 학생도 있어서). 완전히
    // 똑같은 교재+학년+학기 조합만 덮어씁니다(중복 방지).
    const plans = toList(student.studyPlans).filter(plan => !(plan.material === material && plan.grade === grade && plan.term === term));
    plans.push({ material, grade, term });
    const { error } = await supabase.from("students").update({ study_plans: plans }).eq("id", studentId);
    if (error) { showMessage(`${student.name} 교재 설정 실패: ${error.message}`); return false; }
  }
  await loadAllData();
}

async function changePassword(data) {
  if (data.password !== data.confirm) {
    showMessage("비밀번호 확인이 일치하지 않습니다.");
    return false;
  }
  if (data.password.trim().length < 4) {
    showMessage("비밀번호는 4자리 이상으로 입력해주세요.");
    return false;
  }
  const { error: authError } = await supabase.auth.updateUser({ password: authPassword(data.password) });
  if (authError) { showMessage(`비밀번호 변경 실패: ${authError.message}`); return false; }
  await supabase.rpc("complete_password_change");
  session.mustChangePassword = false;
  await loadAllData();
}

// 아래 세 함수는 학생/학부모가 같은 계정을 다른 기기에서 동시에 쓸 수 있다는 전제로,
// 자기가 건드리는 컬럼만 upsert 페이로드에 넣습니다 — PostgREST upsert는 payload에 없는
// 컬럼은 기존 행을 건드리지 않으므로, 다른 기기가 그 사이 바꾼 keywords 등을 덮어쓰지 않습니다.
// keywords 자체를 바꾸는 toggleKeyword만 DB 함수(toggle_confirmation_keyword)로 원자적으로 처리합니다
// (읽고-고치고-저장 방식은 두 기기가 1초 안에 서로 다른 키워드를 누르면 하나가 유실될 수 있어서).
async function confirmRecord(recordId) {
  const record = toList(state.records).find(r => r.id === recordId);
  if (!record) return;
  const studentId = currentStudentId();
  const keywords = keywordList(record);
  const existing = getConfirmation(recordId, studentId);
  const checked = toList(existing?.keywords);
  if (keywords.length && !keywords.every(keyword => checked.includes(keyword))) return;
  const { error } = await supabase.from("record_confirmations").upsert({
    record_id: recordId, student_id: studentId, version: record.version,
    confirmed_at: new Date().toISOString()
  }, { onConflict: "record_id,student_id" });
  if (error) { showMessage(`확인 처리 실패: ${error.message}`); return; }
  await loadAllData();
}

// 형제/자매 화면을 보고 있을 때는 그 형제/자매 몫으로 토글해야 하므로
// 대상 학생 id를 함께 넘깁니다(기본은 로그인한 본인). 서버 쪽 RPC가
// 본인이거나 같은 family_id의 형제/자매일 때만 허용합니다.
async function toggleKeyword(recordId, keyword) {
  const { error } = await supabase.rpc("toggle_confirmation_keyword", {
    p_record_id: recordId, p_keyword: keyword, p_student_id: currentStudentId()
  });
  if (error) { showMessage(`처리 실패: ${error.message}`); return; }
  await loadAllData();
}

async function confirmAssignment(recordId) {
  const record = toList(state.records).find(r => r.id === recordId);
  const studentId = currentStudentId();
  const existing = getConfirmation(recordId, studentId);
  const { error } = await supabase.from("record_confirmations").upsert({
    record_id: recordId, student_id: studentId,
    version: record?.version ?? existing?.version ?? 0,
    assignment_confirmed: true,
    assignment_confirmed_at: new Date().toISOString()
  }, { onConflict: "record_id,student_id" });
  if (error) { showMessage(`처리 실패: ${error.message}`); return; }
  await loadAllData();
}

// 학습기록에 학부모/학생 또는 강사·원장이 자유롭게 남기는 코멘트를 추가합니다.
// 학생 화면에서 쓸 땐 studentId 없이 호출되어 currentStudentId()(본인 또는
// 지금 보고 있는 형제/자매)로 채워지고, 강사/원장 수신함의 답글에서는
// form의 data-student-id로 정확한 대상 학생을 지정합니다.
async function addComment(form, data) {
  const recordId = form.dataset.recordId;
  const studentId = form.dataset.studentId || currentStudentId();
  const content = (data.content || "").trim();
  if (!recordId || !content) return false;
  const { error } = await supabase.from("record_comments").insert({
    record_id: recordId, student_id: studentId, author_id: session.id, author_role: session.role, content
  });
  if (error) { showMessage(`코멘트 등록 실패: ${error.message}`); return false; }
  await loadAllData();
}

// 학부모 코멘트는 강사가 확인하고 원장(관리자/부원장)도 확인해야 "확인 완료"로
// 바뀝니다 — 둘 중 하나만 확인해서는 수신함 알림이 꺼지지 않습니다.
async function confirmCommentTeacher(commentId) {
  if (session.role !== "teacher") return;
  const { error } = await supabase.from("record_comments")
    .update({ teacher_confirmed_at: new Date().toISOString(), teacher_confirmed_by: session.id })
    .eq("id", commentId);
  if (error) { showMessage(`처리 실패: ${error.message}`); return; }
  await loadAllData();
  render();
}

async function confirmCommentAdmin(commentId) {
  if (!canAdmin()) return;
  const { error } = await supabase.from("record_comments")
    .update({ admin_confirmed_at: new Date().toISOString(), admin_confirmed_by: session.id })
    .eq("id", commentId);
  if (error) { showMessage(`처리 실패: ${error.message}`); return; }
  await loadAllData();
  render();
}

async function toggleRecordHidden(recordId) {
  if (!canAdmin()) return;
  const record = toList(state.records).find(r => r.id === recordId);
  if (!record) return;
  const hidden = !record.hidden;
  const { error } = await supabase.from("lesson_records").update({
    hidden, hidden_by: hidden ? session.id : null, hidden_at: hidden ? new Date().toISOString() : null
  }).eq("id", recordId);
  if (error) { showMessage(`처리 실패: ${error.message}`); return; }
  await loadAllData();
}

// 강사가 임시저장한 기록을 발행합니다(관리자/부원장만). 한 건 또는 여러 건을
// 한꺼번에 넘길 수 있습니다(임시저장 목록의 "발행"/"선택 발행").
async function publishRecords(recordIds) {
  if (!canAdmin() || !recordIds.length) return;
  const { error } = await supabase.from("lesson_records").update({ is_draft: false }).in("id", recordIds);
  if (error) { showMessage(`발행 실패: ${error.message}`); return; }
  selectedDraftIds.clear();
  await loadAllData();
  render();
}

async function resetAllStudentPasswords() {
  if (!canAdmin() || studentPasswordReset.running) return;
  const students = toList(state.students).filter(s => s.status !== "삭제");
  if (!students.length) { showMessage("초기화할 학생이 없습니다."); return; }
  if (!studentPasswordReset.armed) { studentPasswordReset.armed = true; render(); return; }
  studentPasswordReset = { running: true, done: 0, total: students.length, failed: [] };
  render();
  try {
    for (const student of students) {
      try {
        const { error } = await invokeAdmin("admin-reset-password", { userId: student.id, newPassword: "1234" });
        if (error) studentPasswordReset.failed.push(`${student.name} (${student.loginId}): ${error}`);
      } catch (error) {
        studentPasswordReset.failed.push(`${student.name} (${student.loginId}): ${error.message || "연결 오류"}`);
      }
      studentPasswordReset.done++;
      render();
    }
  } finally {
    studentPasswordReset.running = false;
    render();
  }
  const { total, failed } = studentPasswordReset;
  showMessage(`비밀번호 초기화 완료: 성공 ${total - failed.length}명 / 실패 ${failed.length}명` + (failed.length ? `\n${failed.join("\n")}` : "\n전체 학생이 1234으로 로그인할 수 있습니다."));
}

async function resetPassword(userId) {
  if (!canAdmin()) return;
  const { error } = await invokeAdmin("admin-reset-password", { userId, newPassword: "1234" });
  if (error) { showMessage(`비밀번호 초기화 실패: ${error}`); return; }
  await loadAllData();
  showMessage("비밀번호가 1234로 초기화되었습니다.");
}

// 재원/휴원/퇴원 상태를 바꿉니다. 재원이 아니면 profiles.active도 꺼서
// 로그인은 막지만, 학생 행과 학습기록은 그대로 남아있으니 나중에 다시
// "재원"으로 되돌리면(재등록) 기존 기록이 그대로 이어집니다.
async function changeStudentStatus(studentId, status) {
  if (!canAdmin()) return;
  if (!STUDENT_STATUSES.includes(status)) return;
  const active = status === "재원";
  const { error: profileError } = await supabase.from("profiles").update({ active }).eq("id", studentId);
  if (profileError) { showMessage(`상태 변경 실패: ${profileError.message}`); return; }
  const { error: studentError } = await supabase.from("students").update({ status }).eq("id", studentId);
  if (studentError) { showMessage(`상태 변경 실패: ${studentError.message}`); return; }
  await loadAllData();
  render();
}

// 학생 표에서 "삭제"를 누르면 여기로 옵니다. 계정을 진짜로 지우지 않고 상태만
// "삭제"로 바꿔서 목록/탭에서 안 보이게 합니다(휴지통으로 이동). 학습기록·
// 시간표·확인내역은 그대로 남고, 휴지통에서 "복구"를 누르면 재원으로 바로
// 돌아옵니다. 실수로 지웠을 때를 위한 안전장치입니다.
async function softDeleteStudent(studentId) {
  if (!canAdmin()) return;
  const student = toList(state.students).find(s => s.id === studentId);
  if (!student) return;
  const confirmed = window.confirm(
    `${student.name} 학생을 목록에서 삭제합니다.\n학습기록은 지워지지 않고, 관리 화면의 "삭제한 학생" 휴지통에서 언제든 복구할 수 있습니다.\n\n삭제할까요?`
  );
  if (!confirmed) return;
  const { error: profileError } = await supabase.from("profiles").update({ active: false }).eq("id", studentId);
  if (profileError) { showMessage(`삭제 실패: ${profileError.message}`); return; }
  const { error: studentError } = await supabase.from("students").update({ status: DELETED_STATUS }).eq("id", studentId);
  if (studentError) { showMessage(`삭제 실패: ${studentError.message}`); return; }
  await loadAllData();
  render();
}

// 휴지통 안의 "완전 삭제"에서만 호출됩니다. 계정과 학습기록·시간표·확인내역까지
// 전부 영구 삭제합니다(되돌릴 수 없음) — 일반적인 경우엔 위의 softDeleteStudent
// (휴지통행)만으로 충분하니, 이 함수는 정말 완전히 지우고 싶을 때만 쓰세요.
async function deleteStudentPermanently(studentId) {
  if (!canAdmin()) return;
  const student = toList(state.students).find(s => s.id === studentId);
  if (!student) return;
  const confirmed = window.confirm(
    `${student.name} 학생을 휴지통에서 완전히 삭제합니다.\n학습기록·시간표·확인내역까지 전부 영구히 사라지고 되돌릴 수 없습니다.\n\n정말 완전히 삭제할까요?`
  );
  if (!confirmed) return;
  const { error } = await invokeAdmin("admin-delete-user", { userId: studentId });
  if (error) { showMessage(`삭제 실패: ${error}`); return; }
  await loadAllData();
  render();
}

async function toggleActive(collection, itemId) {
  if (!canAdmin()) return;
  const item = toList(state[collection]).find(x => x.id === itemId);
  if (!item) return;
  const table = collection === "periods" ? "periods" : "profiles";
  const { error } = await supabase.from(table).update({ active: !item.active }).eq("id", itemId);
  if (error) { showMessage(`처리 실패: ${error.message}`); return; }
  await loadAllData();
}

async function deletePeriod(periodId) {
  if (!canAdmin()) return;
  const period = toList(state.periods).find(item => item.id === periodId);
  if (!period) return;
  await supabase.from("schedules").delete().eq("period", period.name);
  const { error } = await supabase.from("periods").delete().eq("id", periodId);
  if (error) { showMessage(`삭제 실패: ${error.message}`); return; }
  if (selectedPeriod === period.name) {
    selectedPeriod = periodOptions()[0] || DEFAULT_PERIODS[0];
  }
  await loadAllData();
}

async function deleteSchedule(scheduleId) {
  if (!canAdmin()) return;
  const { error } = await supabase.from("schedules").delete().eq("id", scheduleId);
  if (error) { showMessage(`삭제 실패: ${error.message}`); return; }
  await loadAllData();
}

async function init() {
  app.innerHTML = `<main class="login-page"><section class="login-box"><p class="muted">불러오는 중...</p></section></main>`;
  const { data } = await supabase.auth.getSession();
  if (data?.session) {
    const ok = await establishSession(data.session.user.id);
    if (ok) {
      await loadAllData();
    } else {
      await supabase.auth.signOut();
      session = null;
    }
  }
  render();
}

const academy = createAcademy({ db: supabase, context: () => ({session,state,route,modalOpen:!!modal}), refresh: (force=false) => { if (!modal || force===true && modal.type==="studentDetail") render(); }, notices: renderHomeNotices, holiday: holidayOnDate, escape: escapeHtml });
init();
