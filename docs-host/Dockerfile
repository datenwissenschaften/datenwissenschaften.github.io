FROM caddy:2.10-alpine
RUN apk add --no-cache git
COPY Caddyfile /etc/caddy/Caddyfile
COPY start.sh /usr/local/bin/start.sh
EXPOSE 5000
CMD ["sh", "/usr/local/bin/start.sh"]
