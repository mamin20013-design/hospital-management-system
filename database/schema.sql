create extension if not exists "uuid-ossp";

create table users (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  email text unique not null,
  role text,
  created_at timestamp default now()
);

create table patients (
  id uuid primary key default uuid_generate_v4(),
  name text,
  age integer,
  gender text,
  phone text,
  disease text,
  created_at timestamp default now()
);

create table doctors (
  id uuid primary key default uuid_generate_v4(),
  name text,
  specialization text,
  phone text,
  available_days text,
  created_at timestamp default now()
);

create table appointments (
  id uuid primary key default uuid_generate_v4(),
  patient_id uuid references patients(id),
  doctor_id uuid references doctors(id),
  appointment_date date,
  appointment_time time,
  status text default 'pending',
  created_at timestamp default now()
);

create table bills (
 id uuid primary key default uuid_generate_v4(),
  patient_id uuid references patients(id),
  amount numeric,
  status text default 'unpaid',
  created_at timestamp default now()
);

-- Trigger to automatically create a profile entry when a new user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, name, email, role)
  values (new.id, new.raw_user_meta_data->>'name', new.email, new.raw_user_meta_data->>'role');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();