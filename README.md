# FEDERaiDE Desktop

FEDERaiDE brings the Mobile chat and IDE to macOS, Windows, and Linux. Desktop runs Fedlite and agent tools in an isolated Lima sandbox.

1. Download the installer for your platform from [Releases](https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/releases).
2. Launch FEDERaiDE and let it prepare the sandbox. Set a keyring password, then add an agent and choose its provider and model.
3. Start a chat. Open the sidebar for teams, agents, themes, voice, and settings. Type **/** to discover chat commands.
4. Open **IDE** to browse, edit, and run workspace files. Open **Actions → Git** in the IDE to review changes, stage files, commit, and manage remotes. Use the terminal button for an interactive sandbox shell.

In **Voice**, choose an agent and enable speech or dictation. For offline dictation, select **On-device Whisper**, choose a size and language, download the model, and save. Hold **Send** to record, then release to put the transcript in the composer.

For FedVoice speech, describe the voice or choose a WAV reference, listen to the preview, and accept the voice. Enable it for the agent and save. The ElevenLabs tab also links to ElevenLabs Voice Design.

Each team opens its own **workspace** folder by default. Open the active workspace from the View menu. The View menu also opens the isolated desktop display for graphical programs. The old **FederateWorkspace** folder remains available under your home folder, inside **Documents** on macOS.

Upgrading from the Python-based Desktop release keeps your existing workspace and Python data on disk. The Fedlite keyring, agents, and chat history start separately.

[Build and maintenance notes](AGENTS.md)


### Active skills and team secrets

Use **/skills** to see the selected agent’s executable skills and passive playbooks. Use **/secrets** to add, replace, or delete entries in the current team’s keyring. The Desktop dialog can also purge the team’s list after confirmation. Use **%mnemonic%** in skill arguments. Fedlite resolves the value locally and redacts saved values from model requests.
