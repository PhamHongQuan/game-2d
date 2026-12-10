import { DEV } from 'cc/env';

/** Chế độ dev: nút DEV ở màn chọn nhân vật, chọn cảnh giới bắt đầu, chiêu ngẫu nhiên.
 *  Chỉ bật khi chạy preview Cocos hoặc bản build mở ở máy mình, bản lên prod tự tắt. */
export const DEV_MODE = DEV || (typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
