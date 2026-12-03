-- 장보기 희망가 토스 알림용 스키마
-- Supabase 대시보드 → SQL Editor에 전체를 붙여넣고 Run 하세요. 여러 번 실행해도 안전해요.
--
-- 구조
-- - 앱(공개 anon 키)은 테이블에 직접 접근할 수 없고, 아래 두 함수만 호출할 수 있어요.
--     sync_price_targets(p_anon_key, p_targets)  : 이 사용자의 희망가 목록을 통째로 저장
--     delete_price_targets(p_anon_key)           : 이 사용자의 희망가 모두 삭제 (알림 해제)
-- - 발송(GitHub Actions)은 service_role 키로 테이블을 직접 읽고 alerted 값을 바꿔요.
-- - 토스 알림 동의를 한 사용자만 서버에 저장돼요. 동의를 끄면 앱이 delete를 호출해요.

create table if not exists public.price_targets (
  anon_key    text        not null,               -- 토스 getAnonymousKey() 해시
  item_id     text        not null,               -- aT 품목 코드
  region      text        not null,               -- aT 시군구 코드
  price       integer     not null,               -- 희망가 (원, 조사 단위 기준)
  alerted     boolean     not null default false, -- 이번 도달에 대해 이미 발송했는지
  notified_at timestamptz,                        -- 마지막 발송 시각
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (anon_key, item_id),
  constraint price_targets_price_range check (price between 1 and 100000000),
  constraint price_targets_item_format check (item_id ~ '^[0-9]{1,6}$'),
  constraint price_targets_region_format check (region ~ '^[0-9]{4}$')
);

-- 앱의 공개 키로는 테이블을 직접 읽거나 쓸 수 없게 막아요 (정책 없음 = 모두 거부).
alter table public.price_targets enable row level security;
revoke all on public.price_targets from anon, authenticated;

create or replace function public.sync_price_targets(p_anon_key text, p_targets jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  t jsonb;
  n integer;
begin
  if p_anon_key is null or length(p_anon_key) < 16 or length(p_anon_key) > 256 then
    raise exception 'invalid anon key';
  end if;
  if p_targets is null or jsonb_typeof(p_targets) <> 'array' then
    raise exception 'targets must be an array';
  end if;
  n := jsonb_array_length(p_targets);
  if n > 10 then
    raise exception 'too many targets (max 10)';
  end if;

  -- 목록에서 빠진 품목은 삭제
  delete from price_targets
   where anon_key = p_anon_key
     and item_id not in (select x->>'itemId' from jsonb_array_elements(p_targets) x);

  for t in select * from jsonb_array_elements(p_targets) loop
    insert into price_targets (anon_key, item_id, region, price, alerted)
    values (p_anon_key, t->>'itemId', t->>'region', (t->>'price')::integer, coalesce((t->>'alerted')::boolean, false))
    on conflict (anon_key, item_id) do update
      set region     = excluded.region,
          price      = excluded.price,
          -- 지역이나 가격이 바뀌면 새 목표라서 발송 상태를 초기화해요.
          alerted    = case when price_targets.region = excluded.region and price_targets.price = excluded.price
                            then price_targets.alerted or excluded.alerted
                            else excluded.alerted end,
          updated_at = now();
  end loop;
  return n;
end;
$$;

create or replace function public.delete_price_targets(p_anon_key text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from price_targets where anon_key = p_anon_key;
$$;

revoke all on function public.sync_price_targets(text, jsonb) from public;
revoke all on function public.delete_price_targets(text) from public;
grant execute on function public.sync_price_targets(text, jsonb) to anon;
grant execute on function public.delete_price_targets(text) to anon;
