FROM node:24.24.0-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8

WORKDIR /opt/course
COPY package.json package-lock.json ./
RUN npm ci --omit=dev \
 && groupadd --gid 10008 lesson08 \
 && useradd --uid 10008 --gid 10008 --no-create-home --shell /usr/sbin/nologin lesson08

COPY server.mjs client.mjs directory-login-flow.mjs ./
# 実行UIDは起動利用者に合わせるため、checkout時のumaskに関係なく読めるようにする
RUN chmod a+r ./*.mjs

USER 10008:10008
ENV PORT=3008
EXPOSE 3008
CMD ["node", "server.mjs"]
