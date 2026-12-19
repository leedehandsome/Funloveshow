-- Run in Supabase SQL Editor. Back up existing data before applying to an existing project.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text,
 currency text not null default 'USD',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.bookings (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 request_type text not null check (request_type in ('consultation','wife_week')),
 duration text not null,
 full_name text not null,
 country text not null,
 tiktok_username text,
 preferred_date date,
 message text,
 payment_method text not null check (payment_method in ('bank_transfer','dogecoin','bnb_bep20')),
 price_usd numeric(12,2) not null check (price_usd > 0),
 currency char(3) not null default 'USD',
 display_amount numeric(14,2) not null,
 exchange_rate numeric(18,8) not null default 1,
 consent boolean not null default false check (consent),
 status text not null default 'submitted',
 payment_status text not null default 'not_paid',
 ticket_code_hash text,
 ticket_expires_at timestamptz,
 payment_verified_at timestamptz,
 selected_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.bookings add column if not exists ticket_code_hash text;
alter table public.bookings add column if not exists ticket_expires_at timestamptz;
alter table public.bookings add column if not exists payment_verified_at timestamptz;
alter table public.bookings add column if not exists selected_at timestamptz;
alter table public.bookings add column if not exists exchange_rate numeric(18,8) not null default 1;
alter table public.bookings add column if not exists display_amount numeric(14,2);
alter table public.bookings add column if not exists currency char(3) not null default 'USD';
alter table public.bookings add column if not exists payment_status text not null default 'not_paid';
alter table public.bookings add column if not exists status text not null default 'submitted';
alter table public.bookings add column if not exists duration text not null default 'consultation';
alter table public.bookings add column if not exists country text not null default '';
alter table public.bookings add column if not exists full_name text not null default '';
alter table public.bookings add column if not exists payment_method text not null default 'bank_transfer';
alter table public.bookings add column if not exists request_type text not null default 'consultation';
alter table public.bookings add column if not exists price_usd numeric(12,2) not null default 1000;
alter table public.bookings add column if not exists consent boolean not null default false;
alter table public.bookings add column if not exists tiktok_username text;
alter table public.bookings add column if not exists preferred_date date;
alter table public.bookings add column if not exists message text;
alter table public.bookings add column if not exists created_at timestamptz not null default now();
alter table public.bookings add column if not exists user_id uuid references auth.users(id) on delete cascade;
create index if not exists bookings_user_created_idx on public.bookings(user_id,created_at desc);
create index if not exists bookings_status_idx on public.bookings(payment_status,status);
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles for select to authenticated using (auth.uid()=id);
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles for insert to authenticated with check (auth.uid()=id);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated using (auth.uid()=id) with check (auth.uid()=id);
drop policy if exists "bookings read own" on public.bookings;
create policy "bookings read own" on public.bookings for select to authenticated using (auth.uid()=user_id);
drop policy if exists "bookings insert own" on public.bookings;
create policy "bookings insert own" on public.bookings for insert to authenticated with check (auth.uid()=user_id and consent=true and payment_status='not_paid' and status='submitted');
drop policy if exists "bookings report payment own" on public.bookings;
-- Users cannot directly update booking rows. Payment reporting is the only user-side update.
create or replace function public.report_payment(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.bookings
     set payment_status = 'reported',
         status = 'payment_reported'
   where id = p_booking_id
     and user_id = auth.uid()
     and payment_status = 'not_paid'
     and status = 'submitted';
  if not found then
    raise exception 'Booking not found or payment cannot be reported in its current state.';
  end if;
end;
$$;
revoke all on function public.report_payment(uuid) from public;
grant execute on function public.report_payment(uuid) to authenticated;
-- All administrative reads and state changes happen server-side using the service role key.
