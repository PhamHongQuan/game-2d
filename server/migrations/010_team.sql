-- ván Đấu Đội của Thí Luyện Tuần: máy chủ tự ghi khi chủ phòng báo hết ván, thời gian bị chặn bởi giờ thật từ lúc vào trận
create table team_runs (
    id bigint generated always as identity primary key,
    week int not null,
    user_ids bigint[] not null,
    names text[] not null,
    chars text[] not null,
    time_sec real not null,
    level int not null,
    kills int not null,
    finished_at timestamptz not null default now()
);

create index team_runs_board on team_runs (week, time_sec desc);
