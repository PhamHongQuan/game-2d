# Phục vụ bản build Web Mobile của Cocos. Thư mục dist do tools/deploy-web.sh chép vào nhánh web-dist
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
