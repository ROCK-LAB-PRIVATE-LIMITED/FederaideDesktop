#!/bin/bash
set -euo pipefail
export DISPLAY=:1

config_dir="$HOME/.config/federaide-desktop"
mkdir -p "$config_dir"
exec 9>"$config_dir/start.lock"
flock 9
exec >>"$config_dir/session.log" 2>&1

if ! command -v bspwm >/dev/null || ! command -v sxhkd >/dev/null ||
    ! command -v polybar >/dev/null || ! command -v rofi >/dev/null ||
    ! command -v feh >/dev/null || ! command -v rsvg-convert >/dev/null ||
    ! command -v xterm >/dev/null; then
    sudo -n apt-get -o Acquire::Retries=2 update
    sudo -n env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
        bspwm sxhkd polybar rofi feh librsvg2-bin xterm
fi

cat > "$config_dir/bspwmrc" <<'BSPWM'
#!/bin/sh
bspc monitor -d 1 2 3 4 5
bspc config border_width 2
bspc config window_gap 9
bspc config split_ratio 0.52
bspc config borderless_monocle true
bspc config gapless_monocle true
bspc config normal_border_color '#313b54'
bspc config focused_border_color '#8da8d5'
BSPWM
chmod 700 "$config_dir/bspwmrc"

shortcuts=$(cat <<'SXHKD'
super + Return
    xterm
super + e
    thunar
super + q
    bspc node -c
super + f
    bspc node -t '~fullscreen'
super + space
    rofi -modi drun,run -show drun
super + shift + space
    bspc node -t '~floating'
super + {Left,Down,Up,Right}
    bspc node -f {west,south,north,east}
super + shift + {Left,Down,Up,Right}
    bspc node -s {west,south,north,east}
super + {1-5}
    bspc desktop -f '^{1-5}'
super + shift + {1-5}
    bspc node -d '^{1-5}'
SXHKD
)
hotkeys=$(mktemp "$config_dir/sxhkdrc.XXXXXX")
printf '%s\n\n%s\n' "$shortcuts" "$(sed 's/^super + /ctrl + alt + /' <<< "$shortcuts")" > "$hotkeys"
reload_hotkeys=false
if cmp -s "$hotkeys" "$config_dir/sxhkdrc"; then
    rm -f "$hotkeys"
else
    mv -f "$hotkeys" "$config_dir/sxhkdrc"
    reload_hotkeys=true
fi

cat > "$config_dir/polybar.ini" <<'POLYBAR'
[bar/federaide]
width = 100%
height = 29
background = #ef161e32
foreground = #e6edf9
font-0 = DejaVu Sans:size=10;2
padding-left = 2
padding-right = 2
module-margin = 1
modules-left = launcher workspaces
modules-right = clock
cursor-click = pointer
override-redirect = false

[module/launcher]
type = custom/text
content = Apps
content-foreground = #b9d2fb
click-left = rofi -modi drun,run -show drun

[module/workspaces]
type = internal/bspwm
format = <label-state>
label-focused = %name%
label-focused-background = #384972
label-focused-padding = 1
label-occupied = %name%
label-occupied-padding = 1
label-empty = %name%
label-empty-foreground = #8895b0
label-empty-padding = 1
label-urgent = %name%
label-urgent-foreground = #ffafbf
label-urgent-padding = 1

[module/clock]
type = internal/date
interval = 1
date = %a %d %b
time = %H:%M
label = %date%  %time%
POLYBAR

rsvg-convert --output "$config_dir/wallpaper.png" <<'WALLPAPER'
<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1200" viewBox="0 0 1920 1200">
  <defs>
    <linearGradient id="sky" x2="1" y2="1">
      <stop stop-color="#101b34"/><stop offset="1" stop-color="#564276"/>
    </linearGradient>
    <linearGradient id="ridge" x2="1" y2="1">
      <stop stop-color="#6da3bf"/><stop offset="1" stop-color="#384568"/>
    </linearGradient>
    <linearGradient id="foreground" x2="1" y2="1">
      <stop stop-color="#79709d"/><stop offset="1" stop-color="#242c4a"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#sky)"/>
  <path d="M0 890C420 1010 658 305 1160 510c330 135 430 256 760-50v740H0Z" fill="url(#ridge)"/>
  <path d="M0 1070C520 1160 725 625 1170 715c360 72 545 228 750-36v521H0Z" fill="url(#foreground)"/>
</svg>
WALLPAPER

for attempt in {1..20}; do
    if xprop -root >/dev/null 2>&1; then break; fi
    if [[ "$attempt" == 20 ]]; then exit 1; fi
    sleep 1
done

if ! bspc query -M >/dev/null 2>&1; then
    # A previously installed sandbox starts Awesome from its old entrypoint.
    if pgrep -u "$(id -u)" -x awesome >/dev/null; then
        pkill -TERM -u "$(id -u)" -x awesome || true
        for attempt in {1..30}; do
            if ! pgrep -u "$(id -u)" -x awesome >/dev/null; then break; fi
            sleep .1
        done
    fi
    nohup bspwm -c "$config_dir/bspwmrc" </dev/null >>"$config_dir/bspwm.log" 2>&1 9>&- &
    wm_pid=$!
    for attempt in {1..30}; do
        if bspc query -M >/dev/null 2>&1; then break; fi
        if ! kill -0 "$wm_pid" 2>/dev/null || [[ "$attempt" == 30 ]]; then
            kill "$wm_pid" 2>/dev/null || true
            exit 1
        fi
        sleep .2
    done
fi

if ! pgrep -u "$(id -u)" -x sxhkd >/dev/null; then
    nohup sxhkd -c "$config_dir/sxhkdrc" </dev/null >>"$config_dir/sxhkd.log" 2>&1 9>&- &
elif "$reload_hotkeys"; then
    pkill -USR1 -u "$(id -u)" -x sxhkd || true
fi
if ! pgrep -u "$(id -u)" -x polybar >/dev/null; then
    nohup polybar -c "$config_dir/polybar.ini" federaide </dev/null >>"$config_dir/polybar.log" 2>&1 9>&- &
fi
feh --no-fehbg --bg-fill "$config_dir/wallpaper.png"

# Only remove the old window manager once bspwm is serving this X session.
legacy_packages=()
for package in awesome awesome-extra; do
    status=$(dpkg-query -W -f='${db:Status-Status}' "$package" 2>/dev/null || true)
    if [[ "$status" == installed || "$status" == config-files ]]; then
        legacy_packages+=("$package")
    fi
done
if ((${#legacy_packages[@]})); then
    sudo -n env DEBIAN_FRONTEND=noninteractive apt-get purge -y "${legacy_packages[@]}"
fi
