-- Every picture the storefront shows. Files live in the public `site-images`
-- storage bucket; the API reads this table and sends browsers to the file.
create table if not exists public.site_images (
  id serial primary key,
  "set" varchar(40) not null,
  name varchar(80) not null,
  path text not null unique,
  alt varchar(200) not null default '',
  mimetype varchar(40) not null,
  width integer not null,
  height integer not null,
  bytes integer not null,
  updated_at timestamp(6) not null default now(),
  constraint site_images_set_name_key unique ("set", name)
);

-- Read through the API only, like every other table here.
alter table public.site_images enable row level security;
revoke all on public.site_images from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 5242880, array['image/webp', 'image/png', 'image/jpeg', 'image/avif'])
on conflict (id) do nothing;
