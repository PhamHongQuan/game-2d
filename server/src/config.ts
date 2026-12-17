function required(name: string): string {
    const v = process.env[name];
    if (!v) throw new Error('Thiếu biến môi trường ' + name);
    return v;
}

const jwtSecret = required('JWT_SECRET');
if (jwtSecret.length < 32) throw new Error('JWT_SECRET phải dài ít nhất 32 ký tự');

export const config = {
    port: Number(process.env.PORT || 8080),
    databaseUrl: required('DATABASE_URL'),
    jwtSecret,
    tokenTtlSec: Number(process.env.TOKEN_TTL_DAYS || 30) * 86400,
    /** origin được gọi API, cách nhau dấu phẩy. Ví dụ https://game.example.com,http://localhost:7456 */
    corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
    /** chạy sau Cloudflare: lấy IP thật từ CF-Connecting-IP để giới hạn tần suất */
    trustCloudflare: process.env.TRUST_CLOUDFLARE !== '0',
    /** đăng nhập Google: bỏ trống thì tắt. publicApiUrl là địa chỉ API người chơi nhìn thấy, ví dụ https://api.example.com */
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    publicApiUrl: (process.env.PUBLIC_API_URL || '').replace(/\/+$/, ''),
    /** mã vào trang thống kê /admin, ít nhất 24 ký tự; bỏ trống thì tắt trang */
    adminToken: process.env.ADMIN_TOKEN || '',
    /** gửi mail qua Resend: bỏ trống thì chỉ in mã ra log, dùng khi chạy thử trên máy */
    resendApiKey: process.env.RESEND_API_KEY || '',
    /** hộp thư nhận góp ý của người chơi, trống thì chỉ in ra log */
    feedbackTo: process.env.FEEDBACK_TO || '',
    mailFrom: process.env.MAIL_FROM || 'Tu Tiên <no-reply@example.com>',
};
