alter table public.mini_banners
  add column if not exists position text not null default 'header';

create or replace function public.validate_mini_banner_position()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.position not in ('header','footer') then
    raise exception 'position deve ser header ou footer';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_validate_mini_banner_position on public.mini_banners;
create trigger trg_validate_mini_banner_position
  before insert or update on public.mini_banners
  for each row execute function public.validate_mini_banner_position();