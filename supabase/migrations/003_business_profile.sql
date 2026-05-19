-- Business profile fields used by the web app

alter table businesses add column if not exists onboarding_complete boolean not null default false;
alter table businesses add column if not exists payment_reminder_message text;
alter table businesses add column if not exists email text;
