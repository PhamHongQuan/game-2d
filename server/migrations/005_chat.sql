-- chat thế giới: lưu để kiểm duyệt và để người mới vào thấy vài tin gần nhất
create table chat (
    id bigint generated always as identity primary key,
    user_id bigint not null references users(id) on delete cascade,
    text text not null,
    at timestamptz not null default now()
);
create index chat_at on chat (at desc);
-- cấm chat tới thời điểm này
alter table users add column muted_until timestamptz;
