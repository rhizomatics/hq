# The production side of a remote lease: exists only while one is open. See ../setup.md.
FROM debian:trixie-slim
ARG FNOX_VERSION=1.54.0
ARG FNOX_SHA256=ce30a18f373b16e6a5eff53641fe223863589b13a5b572c6e12872cc8d33f9ce
ARG UID=1000
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl openssh-client python3 \
    && curl -fsSL -o /tmp/fnox.tgz "https://github.com/jdx/fnox/releases/download/v$FNOX_VERSION/fnox-x86_64-unknown-linux-gnu.tar.gz" \
    && echo "$FNOX_SHA256  /tmp/fnox.tgz" | sha256sum -c - && tar -xzf /tmp/fnox.tgz -C /usr/local/bin fnox \
    && rm -rf /tmp/fnox.tgz /var/lib/apt/lists/* && useradd --uid "$UID" --create-home lease \
    && mkdir -p ~lease/.config && ln -s /vault ~lease/.config/fnox
COPY --chmod=755 remote_lease.py /usr/local/bin/remote_lease.py
USER lease
WORKDIR /tmp
ENTRYPOINT ["remote_lease.py", "open"]
