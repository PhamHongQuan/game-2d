alter table users add column email_verified boolean not null default false;
-- email lấy từ Google đã được Google xác thực
update users set email_verified = true where google_sub is not null and email is not null;
-- một email chỉ gắn với một tài khoản mật khẩu, để quên mật khẩu biết đổi cho ai
create unique index users_email_pw on users (lower(email)) where pass_hash is not null;
-- mã 6 số gửi qua email: kind là verify hoặc reset. Lưu băm, đếm số lần nhập sai
create table email_codes (
    user_id bigint not null references users(id) on delete cascade,
    kind text not null,
    code_hash text not null,
    expires_at timestamptz not null,
    tries int not null default 0,
    primary key (user_id, kind)
);
