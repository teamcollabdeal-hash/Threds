-- Перший коментар під постом (напр. посилання на платформу).
-- Публікується окремою відповіддю від того ж акаунта одразу після основного поста.

alter table posts add column if not exists first_comment text
  check (first_comment is null or char_length(first_comment) <= 500);

alter table publications add column if not exists comment_status text
  check (comment_status in ('pending', 'creating', 'posted', 'failed'));
alter table publications add column if not exists comment_container_id text;
alter table publications add column if not exists comment_media_id text;
alter table publications add column if not exists comment_attempts int not null default 0;
alter table publications add column if not exists comment_after timestamptz;
alter table publications add column if not exists comment_error text;

create index if not exists publications_comment_idx on publications (comment_after)
  where comment_status in ('pending', 'creating');
