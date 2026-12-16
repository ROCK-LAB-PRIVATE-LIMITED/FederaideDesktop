#!/bin/bash
set -e

# 1. Clean up stale X11 lock files and sockets
sudo rm -rf /tmp/.X1-lock /tmp/.X11-unix/X1 /tmp/.X11-unix/X1* /tmp/.X11-unix 2>/dev/null || rm -rf /tmp/.X1-lock /tmp/.X11-unix 2>/dev/null || true
sudo mkdir -p /tmp/.X11-unix && sudo chmod 1777 /tmp/.X11-unix 2>/dev/null || true

# 2. Terminate leftover daemons
sudo pkill -9 -f "Xtigervnc" 2>/dev/null || true
sudo pkill -9 -f "Xvnc" 2>/dev/null || true
sudo pkill -9 -f "websockify" 2>/dev/null || true
sudo pkill -x bspwm 2>/dev/null || true
sudo pkill -x sxhkd 2>/dev/null || true
sudo pkill -x polybar 2>/dev/null || true
sudo pkill -9 -f "pulseaudio" 2>/dev/null || true
sudo pkill -9 -f "ffmpeg" 2>/dev/null || true
sleep 0.3

# 3. Export environment variables and initialize global D-Bus user session bus
export DISPLAY=:1
export XDG_CONFIG_DIRS=/etc/xdg
export XDG_CURRENT_DESKTOP=bspwm
export DESKTOP_SESSION=bspwm
eval $(dbus-launch --sh-syntax)

# 4. Start PulseAudio virtual audio server
pulseaudio --start --exit-idle-time=-1 > /dev/null 2>&1 || true
pactl load-module module-null-sink sink_name=DummyOutput sink_properties=device.description="Virtual_Audio" > /dev/null 2>&1 || true
pactl set-default-sink DummyOutput > /dev/null 2>&1 || true

# 5. Start persistent zero-latency HTTP audio streaming loop on port 6081
(
    while true; do
        ffmpeg -nostdin -f pulse -fragment_size 512 -i DummyOutput.monitor -c:a libmp3lame -b:a 128k -f mp3 -fflags nobuffer -flags low_delay -flush_packets 1 -listen 1 http://0.0.0.0:6081/audio.mp3 > /dev/null 2>&1 || true
        sleep 0.2
    done
) &

# 6. Start TigerVNC Standalone Server on DISPLAY :1
Xtigervnc :1 -geometry 1280x800 -depth 24 -rfbport 5900 -SecurityTypes None -noreset -pn > /dev/null 2>&1 &
sleep 0.5

# 7. Start the tiling desktop
bash /app/configure-sandbox-desktop.sh &

# 8. Start noVNC websockify bridge on port 6080
websockify --web /usr/share/novnc 6080 localhost:5900 > /dev/null 2>&1 &

exec "$@"
