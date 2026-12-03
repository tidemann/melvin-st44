# melvin.st44.no: the plain files in site/ behind nginx, as the container
# melvin-st44 on port 8080 (non-root). nginx-proxy on spzmf terminates TLS and
# proxies melvin.st44.no to http://melvin-st44:8080. Deploy: DEPLOY.md.
FROM nginxinc/nginx-unprivileged:1.31-alpine
COPY infra/nginx.conf /etc/nginx/conf.d/default.conf
COPY site/ /srv/site/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz | grep -qx ok || exit 1
