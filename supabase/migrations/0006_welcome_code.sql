-- 0006_welcome_code.sql
--
-- Backs the welcome email: a unique, single-use 10% code issued once per
-- signup, an unsubscribe token every marketing send needs, and a discount
-- column on orders so a redeemed code still reconciles subtotal + shipping -
-- discount = total on every screen that shows a total.
--
-- Safe to run more than once.

alter table newsletter_signups add column if not exists welcome_code text unique;
alter table newsletter_signups add column if not exists welcome_code_expires_at timestamptz;
alter table newsletter_signups add column if not exists welcome_sent_at timestamptz;
alter table newsletter_signups add column if not exists unsubscribe_token text unique;
alter table newsletter_signups add column if not exists unsubscribed_at timestamptz;

-- Backfill tokens for rows that predate this column (built-in md5(random()),
-- no pgcrypto dependency), then make the column mandatory going forward.
update newsletter_signups
  set unsubscribe_token = md5(random()::text || clock_timestamp()::text || email)
  where unsubscribe_token is null;

alter table newsletter_signups alter column unsubscribe_token set not null;
alter table newsletter_signups
  alter column unsubscribe_token set default md5(random()::text || clock_timestamp()::text);

alter table orders add column if not exists discount numeric not null default 0;

alter table email_copy drop constraint if exists email_copy_template_check;
alter table email_copy
  add constraint email_copy_template_check
  check (template in ('order_confirmation', 'order_shipped', 'order_delivered', 'welcome'));
