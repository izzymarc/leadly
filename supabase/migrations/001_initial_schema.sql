-- Leadly MVP schema
-- Run in Supabase SQL editor or via supabase CLI

create extension if not exists "uuid-ossp";

create type lead_status as enum ('new', 'in_progress', 'converted', 'lost');
create type lead_source as enum ('live', 'imported');
create type invoice_status as enum ('draft', 'sent', 'partial', 'paid', 'overdue');
create type plan_tier as enum ('free', 'growth', 'pro');

create table businesses (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text not null,
  whatsapp_number_id text,
  dialog_api_key_encrypted text,
  auto_reply_message text not null default 'Thanks for reaching out! We will get back to you shortly.',
  follow_up_message text,
  follow_up_hours int not null default 24,
  plan plan_tier not null default 'free',
  leads_this_month int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table leads (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  contact_name text not null,
  phone text not null,
  status lead_status not null default 'new',
  source lead_source not null default 'live',
  message_preview text,
  service_interest text,
  quoted_price numeric(12, 2),
  last_interaction_at timestamptz not null default now(),
  recommended_action text,
  follow_up_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, phone)
);

create table invoices (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  lead_id uuid not null references leads(id) on delete cascade,
  reference text not null unique,
  description text not null,
  total_amount numeric(12, 2) not null,
  amount_paid numeric(12, 2) not null default 0,
  status invoice_status not null default 'draft',
  paystack_reference text,
  payment_link text,
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default uuid_generate_v4(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  amount numeric(12, 2) not null,
  paystack_reference text not null,
  paid_at timestamptz not null default now()
);

create table chat_imports (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  file_name text not null,
  raw_text text,
  status text not null default 'pending',
  leads_extracted int not null default 0,
  created_at timestamptz not null default now()
);

create index idx_leads_business_status on leads(business_id, status);
create index idx_leads_business_source on leads(business_id, source);
create index idx_invoices_business_status on invoices(business_id, status);
create index idx_leads_follow_up on leads(business_id, last_interaction_at)
  where status in ('new', 'in_progress');

alter table businesses enable row level security;
alter table leads enable row level security;
alter table invoices enable row level security;
alter table payments enable row level security;
alter table chat_imports enable row level security;

create policy "Owners manage own business"
  on businesses for all
  using (auth.uid() = owner_id);

create policy "Owners manage own leads"
  on leads for all
  using (
    business_id in (select id from businesses where owner_id = auth.uid())
  );

create policy "Owners manage own invoices"
  on invoices for all
  using (
    business_id in (select id from businesses where owner_id = auth.uid())
  );

create policy "Owners view own payments"
  on payments for select
  using (
    invoice_id in (
      select i.id from invoices i
      join businesses b on b.id = i.business_id
      where b.owner_id = auth.uid()
    )
  );

create policy "Owners manage own imports"
  on chat_imports for all
  using (
    business_id in (select id from businesses where owner_id = auth.uid())
  );
