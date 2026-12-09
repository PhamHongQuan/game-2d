create table users (
    id bigint generated always as identity primary key,
    username text not null,
    username_lower text not null unique,
    pass_hash text not null,
    created_at timestamptz not null default now(),
    last_login timestamptz
);

-- dữ liệu Save.data của game, nguyên khối JSON. version tăng mỗi lần ghi để phát hiện hai máy ghi đè nhau
create table saves (
    user_id bigint primary key references users(id) on delete cascade,
    data jsonb not null,
    version int not null default 1,
    updated_at timestamptz not null default now()
);

-- mỗi ván: tạo lúc bắt đầu, điền kết quả lúc kết thúc. weekly_week null là ván thường
create table runs (
    id uuid primary key default gen_random_uuid(),
    user_id bigint not null references users(id) on delete cascade,
    char_id text not null,
    weekly_week int,
    started_at timestamptz not null default now(),
    finished_at timestamptz,
    time_sec real,
    level int,
    realm_name text,
    kills int,
    ascended boolean not null default false
);

create index runs_board on runs (weekly_week, time_sec desc) where finished_at is not null;
create index runs_user on runs (user_id, started_at desc);
