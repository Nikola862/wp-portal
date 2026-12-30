create table profiles(id uuid primary key references auth.users on delete cascade, name text, email text, is_admin boolean not null default false);
create table projects(id uuid primary key default gen_random_uuid(), client_id uuid not null references profiles, name text not null,
 stage int not null default 1 check(stage between 1 and 3), preview_url text check(preview_url ~ '^https://'),
 approval text check(approval in ('ceka','odobreno','izmene')), comment text, created_at timestamptz default now());
create table materials(id uuid primary key default gen_random_uuid(), project_id uuid not null references projects on delete cascade,
 title text not null, answer text, file_path text, done boolean not null default false, pos serial);

create function is_admin() returns boolean language sql security definer set search_path=public stable as
$$ select coalesce((select is_admin from profiles where id=auth.uid()),false) $$;
create function owns(p text) returns boolean language sql security definer set search_path=public stable as
$$ select exists(select 1 from projects where id::text=p and client_id=auth.uid()) $$;

create function new_user() returns trigger language plpgsql security definer set search_path=public as
$$ begin insert into profiles(id,name,email) values(new.id,new.raw_user_meta_data->>'name',new.email); return new; end $$;
create trigger on_user after insert on auth.users for each row execute function new_user();

create function default_materials() returns trigger language plpgsql security definer set search_path=public as
$$ begin insert into materials(project_id,title) select new.id,t from unnest(array['Logo','Tekst o firmi','Usluge i cene','Fotografije','Radno vreme i adresa','Telefon i društvene mreže']) t; return new; end $$;
create trigger on_project after insert on projects for each row execute function default_materials();

alter table profiles enable row level security;
alter table projects enable row level security;
alter table materials enable row level security;
create policy p1 on profiles for select using(id=auth.uid() or is_admin());
create policy p2 on projects for select using(client_id=auth.uid() or is_admin());
create policy p3 on projects for all using(is_admin()) with check(is_admin());
create policy p4 on materials for select using(owns(project_id::text) or is_admin());
create policy p5 on materials for all using(is_admin()) with check(is_admin());

-- Klijent menja samo ono što ove dve funkcije dozvoljavaju
create function submit_material(mid uuid, txt text, path text) returns void language plpgsql security definer set search_path=public as
$$ begin
 update materials set answer=nullif(trim(txt),''), file_path=coalesce(path,file_path),
  done = nullif(trim(txt),'') is not null or coalesce(path,file_path) is not null
 where id=mid and owns(project_id::text) and (path is null or path like project_id::text||'/%');
 if not found then raise exception 'Nije dozvoljeno'; end if;
end $$;
create function decide(pid uuid, ok boolean, note text) returns void language plpgsql security definer set search_path=public as
$$ begin
 update projects set approval=case when ok then 'odobreno' else 'izmene' end, comment=note
 where id=pid and client_id=auth.uid() and approval='ceka';
 if not found then raise exception 'Nije dozvoljeno'; end if;
end $$;

insert into storage.buckets(id,name,public,file_size_limit) values('materijali','materijali',false,10485760);
create policy s1 on storage.objects for select using(bucket_id='materijali' and (is_admin() or owns((storage.foldername(name))[1])));
create policy s2 on storage.objects for insert with check(bucket_id='materijali' and (is_admin() or owns((storage.foldername(name))[1])));
