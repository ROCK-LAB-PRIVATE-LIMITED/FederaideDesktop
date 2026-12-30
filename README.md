# FEDERaiDE Desktop

[![CI and release](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/actions/workflows/release.yml/badge.svg?branch=main&event=push)](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/actions/workflows/release.yml) [![JavaScript line coverage](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/releases/latest/download/ci-js-lines.png)](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/actions/workflows/release.yml)

[![Latest release](https://img.shields.io/github/v/release/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop?color=0969da)](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/releases/latest) [![Release downloads](https://img.shields.io/github/downloads/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/total?color=087c76)](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/releases) [![Last commit](https://img.shields.io/github/last-commit/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop)](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/commits/main) [![Stars](https://img.shields.io/github/stars/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop?style=flat)](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/stargazers) [![AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-6d48a8)](LICENSE)

[![macOS · Windows · Linux](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux-374151)](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/releases)

FEDERaiDE brings the Mobile chat and IDE to macOS, Windows, and Linux. Desktop runs FEDERaiDE core and agent tools in an isolated Lima sandbox.

The Linux x86-64 AppImage includes QEMU, its libraries and UEFI firmware. You do not need to install QEMU separately. The sandbox still requires hardware virtualization and access to `/dev/kvm` on Linux.

### Starting a chat

Choose **Deep Research**, **Make a game**, **Teach me programming**, or **Teach me FEDERaiDE** to put an editable prompt in the composer. Start a new chat to see new suggestions. Each category has ten ideas. Game prompts default to a touch-friendly HTML, CSS and JavaScript game in one offline file. You can change the engine before sending.

### Steering, Office files and image search

In Settings, **Steer** waits for the current tool or reply. Tap **Send now** or press **Ctrl+S** in the chat input to interrupt and send queued messages. **Immediate** does this automatically. Both hard interrupts stop the active batch and background terminal jobs. Ctrl+S in the IDE still saves your file.

Agents can inspect, create and edit Word, Excel and PowerPoint files in the workspace. For example, ask an agent to center pictures in a DOCX, add figure captions and verify the saved copy. Review each tool’s permissions in the agent editor.

Image search defaults to Openverse. For Google Images, choose it in Settings and configure the SearXNG URL. Check the source licence before reusing images. Use `/limits image_results 3` to request up to three results per search.

1. Download the installer for your platform from [Releases](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/releases).
2. Launch FEDERaiDE and let it prepare the sandbox. Set a keyring password, then add an agent and choose its provider and model.
3. Start a chat. Open the sidebar for teams, agents, themes, voice, and settings. Type **/** to discover chat commands.
4. Open **IDE** to browse, edit, and run workspace files. Open **Actions → Git** in the IDE to review changes, stage files, commit, and manage remotes. Use the terminal button for an interactive sandbox shell.

Use `/limits` in chat to view IDE limits and their defaults. Set `/limits file 16MiB` to raise the 1 MiB file limit, or `/limits file unlimited` to remove it. Bare sizes use KiB. `/limits file reset` restores one setting and `/limits reset` restores all IDE defaults. Settings persist on this installation. Very large files can exhaust available memory.

Use `tabs` for open execution tabs and `runs` for simultaneous runs. Other keys include `lines`, `copy`, `selection_entries`, `csv_rows`, `csv_columns`, `csv_undo`, `csv_paste_chars`, `diff_chars` and `highlight_chars`.

In **Voice**, choose an agent and enable speech or dictation. For offline dictation, select **On-device Whisper**, choose a size and language, download the model, and save. Hold **Send** or **F12** to record. The composer shows a live audio waterfall while the microphone is capturing and inserts the transcript when you release.

For VoxFederaide speech, describe the voice, listen to the preview, and accept the voice. Enable it for the agent and save. The ElevenLabs tab also links to ElevenLabs Voice Design.

Desktop uses the Mobile scheduler, background-session manager, and contractor editor. Install and authenticate coding harnesses inside the sandbox shown by the desktop window. The contractor editor searches the sandbox’s `PATH`, including `/home/federate/.local/bin`. Use an absolute sandbox path for executables outside `PATH`.

Each team opens its own **workspace** folder by default. Open the active workspace from the View menu. The View menu also opens the isolated desktop display for graphical programs. Desktop shares only `~/.fed_desk` with its Lima VM. Team data lives in `~/.fed_desk/data` and team workspaces in `~/.fed_desk/workspaces`. Agents can change files in this share. Keep unrelated files outside it.

At window widths of 1,000 pixels or more the sidebar opens beside chat. Use the menu button to collapse or reopen it. Narrow windows use the overlay drawer.

Under **View**, choose **Restart VM** or **Stop VM and Quit** to stop running jobs. **Delete and Recreate VM** permanently removes software and files stored only in the VM after confirmation. Desktop restarts and provisions a new VM with the same host share. Save your work first.

**View → Automatic Updates** is off by default. Enable it to check and download on launch and install downloaded updates on normal quit. Desktop remembers this choice on this device.

**View → Check for Updates** checks for a new Desktop release. The menu shows download progress and offers installation with a restart when ready. Use **View → Open Releases** for manual updates.

The first launch with this layout provisions a fresh VM under `~/.f-lima-desk`, outside the share. Desktop leaves the previous VM, team files and workspaces in place and does not import them. Native CLI teams remain separate.

Open **Teams** and choose **Permissions** beside a peer of the active team to control which tools, memory and affect it may use for incoming requests. Confirm changes with your master password. You can also use `/dispatch_permissions`.

Use `/tools` to jump to the active agent’s tool settings. Use `/safe`, `/semi` or `/yolo` to select an operating mode.

Run `/team workspace whitelist` to view the active team’s Git checkpoint rules. Supply extensions or filenames to replace the list, for example `/team workspace whitelist .go .md Makefile`. Use `/team workspace whitelist reset` to restore defaults.

**F1–F5** open Teams, Sessions, Settings, the active agent editor, and the agent picker. **F6** cycles through chat, the IDE, and open executions. **F7** creates a folder, **F8** switches the active workspace directory, and **F9** opens Run Settings. **F10** opens the Python executable field, where you can select an existing virtual environment's interpreter.

The colored indicators beside Send show background contractors and chats. A spinning ring shows running work, and a dashed ring marks queued work or a request waiting for you.

Upgrading from the Python-based Desktop release keeps your existing workspace and Python data on disk. The FEDERaiDE keyring, agents, and chat history start separately.

[Build and maintenance notes](AGENTS.md)


### Active skills and team secrets

Use **/skills** to see the selected agent’s executable skills and passive playbooks. Use **/secrets** to add, replace, or delete entries in the current team’s keyring. The Desktop dialog can also purge the team’s list after confirmation. Use **%mnemonic%** in skill arguments. FEDERaiDE resolves the value locally and redacts saved values from model requests.

## Release version

Edit the root `VERSION` file to set the app release and its dependencies. Keep the leading `v` on every tag.

```json
{
  "app": "v2.0.71",
  "mobile": "v1.1.72",
  "core": "v3.0.59"
}
```

Desktop takes the UI and bridge from `mobile` and builds that bridge against `core`. Both tags must be published before building. The release workflow and `npm run prepare:desktop` sync `app` into Electron metadata.
