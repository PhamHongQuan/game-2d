-- số liệu game chỉnh từ trang admin, chỉ giữ phần khác mặc định trong code. Một dòng duy nhất
create table game_config (
    id int primary key default 1 check (id = 1),
    data jsonb not null,
    updated_at timestamptz not null default now()
);
