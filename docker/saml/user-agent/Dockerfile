FROM node:24.24.0-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8

RUN groupadd --gid 10010 lesson09 \
 && useradd --uid 10010 --gid 10010 --no-create-home --shell /usr/sbin/nologin lesson09

WORKDIR /opt/course
COPY --chown=10010:10010 docker/saml/user-agent/client.mjs ./client.mjs
# 実行UIDは起動利用者に合わせるため、checkout時のumaskに関係なく読めるようにする
RUN chmod a+r client.mjs

USER 10010:10010
ENV NODE_ENV=production
CMD ["node", "client.mjs", "idle"]
