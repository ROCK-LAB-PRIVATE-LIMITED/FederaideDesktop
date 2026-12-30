#!/bin/bash
set -euo pipefail
cd /usr
mkdir -p /bundle/{bin,share/qemu,libexec/qemu/{lib,modules,licenses}}
runtime=/bundle/libexec/qemu
for name in qemu-img qemu-system-x86_64; do
    install -m755 "bin/$name" "$runtime/$name"
    install -m755 /build/launcher "/bundle/bin/$name"
done

# Modules are loaded dynamically, so include their dependencies in the closure.
shopt -s nullglob
modules=(lib/x86_64-linux-gnu/qemu/*.so)
if (( ${#modules[@]} )); then
    cp -L "${modules[@]}" "$runtime/modules/"
fi
ldd bin/qemu-img bin/qemu-system-x86_64 "${modules[@]}" > /tmp/links
if grep 'not found' /tmp/links; then exit 1; fi
awk '$2 == "=>" && $3 ~ /^\// {print $3}' /tmp/links | sort -u |
    while read -r lib; do cp -L "$lib" "$runtime/lib/"; done
install -m755 /lib64/ld-linux-x86-64.so.2 "$runtime/loader"

# Lima searches ../share/qemu relative to the qemu-system executable.
for dir in share/seabios share/qemu; do
    find -L "$dir" -maxdepth 1 -type f -exec cp -L -t /bundle/share/qemu {} +
done
install -m644 share/OVMF/OVMF_CODE_4M.fd /bundle/share/qemu/edk2-x86_64-code.fd
dpkg-query -W -f='${binary:Package}\t${Version}\t${source:Package}\t${source:Version}\n' > "$runtime/packages.tsv"
for notice in share/doc/*/copyright; do
    pkg=${notice%/copyright}
    cp -L "$notice" "$runtime/licenses/${pkg##*/}.txt"
done
cp -rL share/common-licenses "$runtime/licenses/"
