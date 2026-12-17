-- đăng ký bằng mật khẩu chỉ thành tài khoản khi nhập đúng mã email; bản chờ không giữ email
alter table users add column pending boolean not null default false;
drop index users_email_pw;
create unique index users_email_pw on users (lower(email)) where pass_hash is not null and not pending;
