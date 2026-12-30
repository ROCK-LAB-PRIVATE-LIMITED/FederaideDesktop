# Maintaining FEDERaiDE Desktop

## Source ownership

- Mobile owns shared chat and IDE HTML, CSS, JavaScript, and translations. Update common behavior in Mobile, then advance the mobile field in VERSION to the published Mobile release tag. Use the shared translation CSV for shared UI strings.
- Fedlite owns agents, model calls, sessions, teams, memory, tools, Git and its credentials. Desktop builds the bridge from the exact core release tag in Desktop VERSION. Keep the bridge and UI on the same Mobile revision.
- main.js manages Electron and the Lima/Docker sandbox. desktop-host.js handles platform services for the shared renderer. desktop-transport.js owns JSON-line IPC and private response IDs. desktop-media.js handles the desktop microphone and playback. desktop-voice.js owns the isolated Voice settings window, and desktop-whisper.js verifies local model downloads and runs offline dictation inside the sandbox.
- Keep keyring passwords in the Electron main process after unlock. Use the isolated settings window for credential forms and avoid passing raw credentials back into the chat renderer. Keep Electron integration scoped to trusted top-level frames and execute tools, including Git, through the sandbox.
- The Fedlite container and workspace persist across launches. The existing Python container and its data remain available for recovery. Avoid resetting or replacing existing Lima/Docker state during regular upgrades.

## Build and verify

For Linux x64 packaging, run `python3 fetch-bin.py linux-x64` with Docker Buildx available. This stages Lima and the private QEMU runtime under `resources/bin/linux-x64`. The release job checks the packaged runtime in a minimal container without host QEMU. On a Linux machine with KVM, also test a fresh VM and a returning VM.

**npm run prepare:desktop** stages the UI from the sibling FederaideMobile repository and builds Linux engine binaries from the sibling federaide-lite repository. Set **FEDERAIDE_MOBILE_SOURCE_REPO** and **FEDLITE_SOURCE_REPO** to use other checkout paths. Both release tags must exist in their respective checkouts.

**npm test** checks the generated browser scripts and bridge transport. The release workflow builds both Linux engine architectures and whisper.cpp inside Debian, verifies the amd64 handshake and a local transcription, and packages the assets for Desktop. For private source repos, configure **FEDERAIDE_SOURCE_TOKEN** with read access to Mobile and Fedlite.

Before releasing, launch on each supported host and verify existing workspace access, first-run and returning keyring flows, chat and team switching, terminal, IDE Git, media, and voice. Check that the shared renderer loads before testing changes that require a provider.
