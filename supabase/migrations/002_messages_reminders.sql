-- Messages log + payment reminder tracking

create table if not exists messages (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid not null references leads(id) on delete cascade,
  direction text not null check (direction in ('inbound', 'outbound')),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists payment_reminders (
  id uuid primary key default uuid_generate_v4(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  sent_at timestamptz not null default now()
);

alter table invoices add column if not exists deposit_amount numeric(12, 2);
alter table invoices add column if not exists reminder_sent_at timestamptz;

create index if not exists idx_messages_lead on messages(lead_id, created_at desc);

alter table messages enable row level security;

create policy "Owners view messages for own leads"
  on messages for select
  using (
    lead_id in (
      select l.id from leads l
      join businesses b on b.id = l.business_id
      where b.owner_id = auth.uid()
    )
  );

create policy "Service can insert messages"
  on messages for insert
  with check (true);
