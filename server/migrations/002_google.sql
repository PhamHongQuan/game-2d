-- tài khoản Google không có mật khẩu
alter table users alter column pass_hash drop not null;
alter table users add column google_sub text unique;
alter table users add column email text;
