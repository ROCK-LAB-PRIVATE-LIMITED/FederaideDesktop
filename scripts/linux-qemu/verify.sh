#!/bin/sh
set -eu
root=$1
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
"$root/bin/qemu-img" create -f qcow2 "$work/disk" 16M
"$root/bin/qemu-img" info --output=json --force-share "$work/disk" | grep -q qcow2
"$root/bin/qemu-system-x86_64" -accel help | grep -qw kvm
# Instantiate the machine without needing /dev/kvm or booting a guest in CI.
echo quit | timeout 30 "$root/bin/qemu-system-x86_64" \
    -machine q35,accel=tcg -S -nodefaults -display none -monitor stdio \
    -drive "if=pflash,format=raw,readonly=on,file=$root/share/qemu/edk2-x86_64-code.fd" \
    -drive "if=virtio,format=qcow2,file=$work/disk" \
    -nic user,model=virtio-net-pci -virtfs "local,path=$work,mount_tag=test,security_model=none"
