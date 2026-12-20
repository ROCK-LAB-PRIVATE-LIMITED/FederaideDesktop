# FEDERaiDE Desktop

FEDERaiDE brings the Mobile chat and IDE to macOS, Windows, and Linux. Desktop runs Fedlite and agent tools in an isolated Lima sandbox.

1. Download the installer for your platform from [Releases](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/releases).
2. Launch FEDERaiDE and let it prepare the sandbox. Set a keyring password, then add an agent and choose its provider and model.
3. Start a chat. Open the sidebar for teams, agents, themes, voice, and settings. Type **/** to discover chat commands.
4. Open **IDE** to browse, edit, and run workspace files. Open **Actions → Git** in the IDE to review changes, stage files, commit, and manage remotes. Use the terminal button for an interactive sandbox shell.

In **Voice**, choose an agent and enable speech or dictation. For offline dictation, select **On-device Whisper**, choose a size and language, download the model, and save. Hold **Send** or **F12** to record. The composer shows a live audio waterfall while the microphone is capturing and inserts the transcript when you release.

For VoxFederaide speech, describe the voice, listen to the preview, and accept the voice. Enable it for the agent and save. The ElevenLabs tab also links to ElevenLabs Voice Design.

Desktop uses the Mobile scheduler, background-session manager, and contractor editor. Install and authenticate coding harnesses inside the sandbox shown by the desktop window. The contractor editor searches the sandbox’s `PATH`, including `/home/federate/.local/bin`. Use an absolute sandbox path for executables outside `PATH`.

Each team opens its own **workspace** folder by default. Open the active workspace from the View menu. The View menu also opens the isolated desktop display for graphical programs. The old **FederateWorkspace** folder remains available under your home folder, inside **Documents** on macOS.

**F1–F5** open Teams, Sessions, Settings, the active agent editor, and the agent picker. **F6** cycles through chat, the IDE, and open executions. **F7** creates a folder, **F8** switches the active workspace directory, and **F9** opens Run Settings. **F10** opens the Python executable field, where you can select an existing virtual environment's interpreter.

The colored indicators beside Send show background terminals, contractors, and chats. A spinning ring shows work or recent shell output, and a dashed ring marks queued work or a request waiting for you.

Upgrading from the Python-based Desktop release keeps your existing workspace and Python data on disk. The Fedlite keyring, agents, and chat history start separately.

[Build and maintenance notes](AGENTS.md)


### Active skills and team secrets

Use **/skills** to see the selected agent’s executable skills and passive playbooks. Use **/secrets** to add, replace, or delete entries in the current team’s keyring. The Desktop dialog can also purge the team’s list after confirmation. Use **%mnemonic%** in skill arguments. Fedlite resolves the value locally and redacts saved values from model requests.
