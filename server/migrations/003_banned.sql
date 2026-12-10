-- người gian lận: vẫn chơi được nhưng không hiện trên Thiên Bảng
alter table users add column banned boolean not null default false;
