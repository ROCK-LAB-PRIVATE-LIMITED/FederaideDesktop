FROM debian:trixie-slim AS stage
RUN apt-get update && apt-get install -y --no-install-recommends \
    qemu-system-x86 qemu-utils ovmf seabios ipxe-qemu
COPY collect.sh launcher /build/
RUN bash /build/collect.sh

# No host QEMU, firmware or glibc available during this test.
FROM busybox:musl AS verify
COPY --from=stage /bundle /bundle
COPY verify.sh /verify.sh
RUN sh /verify.sh /bundle

FROM scratch
COPY --from=verify /bundle/ /
