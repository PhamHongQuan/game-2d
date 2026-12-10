-- mốc gần nhất client gửi trong ván, dùng để kiểm nhịp chơi lúc nộp kết quả
alter table runs add column cp_time real, add column cp_kills int, add column cp_at timestamptz;
-- token cấp trước thời điểm này bị vô hiệu: đăng xuất mọi máy khi tài khoản bị lộ
alter table users add column tokens_valid_after timestamptz;
