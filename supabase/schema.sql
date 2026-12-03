-- Madrasa Manager — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Execute this script once in Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.schools (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  school_name text not null,
  school_subtitle text not null default '',
  school_logo_url text not null default '',
  school_address text not null default '',
  school_phone text not null default '',
  school_email text not null default '',
  principal_name text not null default '',
  academic_year text not null default '2025 - 2026',
  preferred_lang text not null default 'fr',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.students (
  id text primary key,
  school_id text not null references public.schools(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  matricule text not null,
  first_name text not null,
  last_name text not null default '',
  full_name text not null,
  class_group text not null,
  status text not null default 'ACTIVE',
  avatar_url text not null default '',
  birth_date text not null default '',
  blood_group text not null default 'O+',
  nationality text not null default '',
  address text not null default '',
  grade_average numeric not null default 15,
  rank_in_class text not null default '1 / 20',
  attendance_rate integer not null default 98,
  absences_count integer not null default 0,
  tardiness_count integer not null default 0,
  parents jsonb not null default '[]'::jsonb,
  transactions jsonb not null default '[]'::jsonb,
  subject_grades jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id text primary key,
  school_id text not null references public.schools(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  subject text not null,
  class_groups jsonb not null default '[]'::jsonb,
  email text not null default '',
  phone text not null default '',
  status text not null default 'ACTIVE',
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.receipts (
  id text primary key,
  school_id text not null references public.schools(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  student_name text not null,
  student_initials text not null,
  matricule text not null,
  amount numeric not null default 0,
  currency text not null default '€',
  date text not null,
  status text not null default 'CONFIRMED',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id text primary key,
  school_id text not null references public.schools(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  description text not null,
  amount numeric not null default 0,
  currency text not null default '€',
  payment_method text not null default 'Virement',
  status text not null default 'PAID',
  type text not null default 'EXPENSE',
  category text not null default 'General',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  school_id text not null references public.schools(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  type text not null default 'registration',
  title text not null,
  message text not null,
  time_ago text not null,
  read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exams (
  id text primary key,
  school_id text not null references public.schools(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text not null,
  class_group text not null,
  date text not null,
  total_points numeric not null default 20,
  average_grade numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.grades (
  id text primary key,
  school_id text not null references public.schools(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  student_id text not null,
  student_name text not null,
  exam_id text not null,
  score numeric not null default 0,
  remarks text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for multi-tenant isolation & fast queries
create index if not exists idx_schools_owner on public.schools(owner_id);
create index if not exists idx_students_school on public.students(school_id, owner_id);
create index if not exists idx_teachers_school on public.teachers(school_id, owner_id);
create index if not exists idx_receipts_school on public.receipts(school_id, owner_id);
create index if not exists idx_expenses_school on public.expenses(school_id, owner_id);
create index if not exists idx_notifications_school on public.notifications(school_id, owner_id);
create index if not exists idx_exams_school on public.exams(school_id, owner_id);
create index if not exists idx_grades_school on public.grades(school_id, owner_id);

-- Enable Row Level Security (RLS) on all tables
alter table public.schools enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.receipts enable row level security;
alter table public.expenses enable row level security;
alter table public.notifications enable row level security;
alter table public.exams enable row level security;
alter table public.grades enable row level security;

-- Owner-scoped policies for each table
drop policy if exists "schools_owner_all" on public.schools;
create policy "schools_owner_all" on public.schools
  for all
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "students_owner_all" on public.students;
create policy "students_owner_all" on public.students
  for all
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "teachers_owner_all" on public.teachers;
create policy "teachers_owner_all" on public.teachers
  for all
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "receipts_owner_all" on public.receipts;
create policy "receipts_owner_all" on public.receipts
  for all
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "expenses_owner_all" on public.expenses;
create policy "expenses_owner_all" on public.expenses
  for all
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "notifications_owner_all" on public.notifications;
create policy "notifications_owner_all" on public.notifications
  for all
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "exams_owner_all" on public.exams;
create policy "exams_owner_all" on public.exams
  for all
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "grades_owner_all" on public.grades;
create policy "grades_owner_all" on public.grades
  for all
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- Enable Realtime replication (safe if already enabled)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'schools', 'students', 'teachers', 'receipts',
    'expenses', 'notifications', 'exams', 'grades'
  ]
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;
