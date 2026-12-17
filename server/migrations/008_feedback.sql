-- góp ý lưu lại để gom theo chủ đề, fix xong báo tin cho đúng người đã báo
create table tickets (
    id bigint generated always as identity primary key,
    title text not null,
    created_at timestamptz not null default now()
);
-- notified_at đánh dấu từng góp ý đã được báo tin, người báo sau vẫn nhận được ở lần gửi kế tiếp
create table feedback (
    id bigint generated always as identity primary key,
    user_id bigint not null references users(id) on delete cascade,
    text text not null,
    ua text not null default '',
    ticket_id bigint references tickets(id) on delete set null,
    notified_at timestamptz,
    created_at timestamptz not null default now()
);
create index feedback_ticket on feedback (ticket_id);
