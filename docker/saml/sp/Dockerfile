FROM node:24.24.0-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl=3.0.20-1~deb12u2 \
 && apt-get clean \
 && rm -rf /var/lib/apt/lists/* \
 && groupadd --gid 10009 lesson09 \
 && useradd --uid 10009 --gid 10009 --no-create-home --shell /usr/sbin/nologin lesson09

WORKDIR /opt/course
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY --chown=10009:10009 packages/saml-strict ./packages/saml-strict
COPY --chown=10009:10009 docker/saml/sp ./docker/saml/sp
# 実行UIDは起動利用者に合わせるため、checkout時のumaskに関係なく読めるようにする
RUN chmod -R a+rX packages docker

USER 10009:10009
ENV NODE_ENV=production
EXPOSE 3009
CMD ["node", "docker/saml/sp/server.mjs"]
