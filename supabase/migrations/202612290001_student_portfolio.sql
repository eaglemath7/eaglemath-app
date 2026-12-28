begin;
create function public.portfolio_staff(s uuid) returns boolean language sql stable
set search_path=public as $$
 select coalesce(academy_role()='admin' or
  (academy_role()='teacher' and academy_assigned_teacher(s)),false)
$$;
revoke execute on function public.portfolio_staff(uuid) from public, anon;
grant execute on function public.portfolio_staff(uuid) to authenticated;

create table public.student_consultations (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references students(id),
 writer uuid not null default auth.uid() references profiles(id),
 day date not null, party text not null check(length(trim(party)) between 1 and 80),
 note text not null check(length(trim(note)) between 1 and 12000),
 follow_up text not null default '', follow_date date,
 created_at timestamptz not null default now()
);
create index consultations_student_day on student_consultations(student_id,day desc);
alter table student_consultations enable row level security;
revoke all on student_consultations from public,anon,authenticated;
grant select,insert(student_id,day,party,note,follow_up,follow_date) on student_consultations to authenticated;
create policy consultation_read on student_consultations for select to authenticated using(portfolio_staff(student_id));
create policy consultation_add on student_consultations for insert to authenticated with check(portfolio_staff(student_id) and writer=auth.uid());

create table public.school_exam_notes (
 id uuid primary key default gen_random_uuid(),
 label text not null check(length(trim(label)) between 1 and 100),
 markdown text not null check(length(trim(markdown)) between 1 and 100000)
);
create table public.student_term_reports (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references students(id),
 school_note uuid references school_exam_notes(id),
 year integer not null check(year between 2000 and 2200),
 grade text not null, exam text not null check(exam in ('중간고사','기말고사')), score numeric check(score between 0 and 100),
 term integer not null check(term in (1,2)),
 title text not null check(length(trim(title)) between 1 and 100),
 markdown text not null default '' check(length(markdown)<=100000),
 unique(student_id,year,term,exam),
 published boolean not null default false,
 version integer not null default 1
);
create index reports_student_term on student_term_reports(student_id,year desc,term desc);
alter table school_exam_notes enable row level security;
alter table student_term_reports enable row level security;
revoke all on school_exam_notes,student_term_reports from public,anon,authenticated;
grant select on school_exam_notes,student_term_reports to authenticated;
grant insert(label,markdown) on school_exam_notes to authenticated;
grant insert(student_id,school_note,year,term,grade,exam,score,title,markdown),update(school_note,score,title,markdown,published,version) on student_term_reports to authenticated;
create policy report_read on student_term_reports for select to authenticated using(
 portfolio_staff(student_id) or (published and student_id in (select family_student_ids())));
create policy report_insert on student_term_reports for insert to authenticated with check(portfolio_staff(student_id) and not published);
create policy report_update on student_term_reports for update to authenticated
 using(academy_role()='admin' or (not published and portfolio_staff(student_id)))
 with check(academy_role()='admin' or (not published and portfolio_staff(student_id)));
create policy school_note_read on school_exam_notes for select to authenticated using(
 academy_role() in ('admin','teacher') or exists(select 1 from student_term_reports where school_note=school_exam_notes.id));
create policy school_note_insert on school_exam_notes for insert to authenticated with check(academy_role()='admin');

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('term-images','term-images',false,10485760,array['image/jpeg','image/png','image/webp']);
create policy term_images_read on storage.objects for select to authenticated using(
 bucket_id='term-images' and exists(select 1 from student_term_reports r where r.id::text=(storage.foldername(name))[1]));
create policy term_images_add on storage.objects for insert to authenticated with check(
 bucket_id='term-images' and exists(select 1 from student_term_reports r where r.id::text=(storage.foldername(name))[1]
 and not r.published and portfolio_staff(r.student_id)));
create table public.student_book_tracks(
 student_id uuid not null references students(id), book text not null check(length(book) between 1 and 250),
 edition text not null default '',last_page integer check(last_page between 1 and 5000),
 current_page integer check(current_page between 1 and 5000),
 completed integer[] not null default '{}', version integer not null default 1,
 primary key(student_id,book),
 check(current_page<=last_page and cardinality(completed)<=5000 and 1<=all(completed) and coalesce(last_page,5000)>=all(completed))
);
alter table student_book_tracks enable row level security;
revoke all on student_book_tracks from public,anon,authenticated;
grant select,insert,update(edition,last_page,current_page,completed,version) on student_book_tracks to authenticated;
create policy book_track_access on student_book_tracks for all to authenticated using(portfolio_staff(student_id)) with check(portfolio_staff(student_id));
commit;
