import { htmlText, scriptTextMap } from './uiText.mjs';

export const ideGitMarkup = () => `
<div id="ide-git" hidden role="region" aria-label="${htmlText('mobile_git_title')}">
    <div class="ide-toolbar ide-git-bar">
        <button type="button" id="ide-git-back">← ${htmlText('mobile_ide_title')}</button>
        <strong>${htmlText('mobile_git_title')}</strong>
        <button type="button" id="ide-git-refresh">${htmlText('mobile_git_rescan')}</button>
    </div>
    <div id="ide-git-location"></div>
    <div class="ide-toolbar" id="ide-git-tabs" role="tablist" aria-label="${htmlText('mobile_git_title')}"></div>
    <div id="ide-git-notice" role="status" hidden></div>
    <div id="ide-git-content" role="tabpanel"></div>
    <div class="ide-toolbar" id="ide-git-actions"></div>
</div>`;

export const ideGitStyles = `
    #ide-git {
        position: absolute; inset: 0; z-index: 7; display: flex; flex-direction: column;
        min-height: 0; background: var(--bg-base); font: .84rem var(--font-mono); color: var(--text-main);
    }
    #ide-git .ide-git-bar { justify-content: space-between; }
    #ide-git-location, #ide-git-notice { padding: .4rem .75rem; overflow-wrap: anywhere; color: var(--text-muted); }
    #ide-git-notice[data-error="true"] { color: var(--brand-red); }
    #ide-git-tabs button[aria-selected="true"] { color: var(--brand-teal); border-bottom: 2px solid currentColor; }
    #ide-git-content { flex: 1 1 0; min-height: 0; overflow: auto; padding: .45rem .75rem; }
    #ide-git-content :is(p, form) { margin: .3rem 0 .65rem; }
    #ide-git-content form { display: grid; gap: .4rem; }
    #ide-git-content .ide-git-row { display: flex; align-items: center; gap: .35rem; min-width: 0; }
    #ide-git-content .ide-git-row:nth-of-type(even) { background: var(--bg-surface); }
    #ide-git-content .ide-git-row > button:first-of-type { text-align: start; flex: 1; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
    #ide-git-content .ide-git-branch { flex-wrap: wrap; padding-inline: .35rem; }
    #ide-git-content .ide-git-branch > span { flex: 1 0 100%; padding-block: .4rem; overflow-wrap: anywhere; }
    #ide-git-content .ide-git-branch > button:first-of-type { flex: 0 0 auto; }
    #ide-git-content .ide-git-row input { margin-inline: .3rem; accent-color: var(--brand-primary); }
    #ide-git-content .ide-git-folder > button { color: var(--brand-teal); min-width: 0; }
    #ide-git-content .ide-git-children { padding-inline-start: .75rem; border-inline-start: 1px solid var(--border-subtle); }
    #ide-git-content .ide-git-row[data-status="modified"] > button:first-of-type { color: var(--brand-primary); }
    #ide-git-content .ide-git-row[data-status="untracked"] > button:first-of-type { color: var(--brand-teal); }
    #ide-git-content .ide-git-row[data-status="staged"] > button:first-of-type { color: var(--brand-green); }
    #ide-git-content .ide-git-row[data-status="conflict"] > button:first-of-type { color: var(--brand-red); }
    #ide-git-content pre { margin: 0; min-width: max-content; font: inherit; background: var(--code-block-bg); }
    #ide-git-content pre span { display: block; min-height: 1.25em; }
    #ide-git-content .git-added { color: var(--brand-green); background: var(--theme-insert-bg); }
    #ide-git-content .git-removed { color: var(--brand-red); background: var(--theme-delete-bg); }
    #ide-git-content .git-hunk { color: var(--brand-primary); }
    #ide-git-actions { border-top: 1px solid var(--border-subtle); border-bottom: none; }
`;

export const ideGitView = () => String.raw`
        const ideGitLabels = ${scriptTextMap('mobile_git_')};
        const gitPanel = document.getElementById('ide-git');
        const gitBody = document.getElementById('ide-git-content');
        const gitActions = document.getElementById('ide-git-actions');
        const gitNotice = document.getElementById('ide-git-notice');
        const gitTabs = document.getElementById('ide-git-tabs');
        let gitView = null;
        const gitLabel = name => ideGitLabels[name];

        function openIDEGit() {
            gitView = { folder: ideDirectory.get(ideWorkspace)?.path || '.', workspace: ideWorkspace,
                tab: 'changes', filter: 'changed_files', marks: new Set(), expanded: new Set(), page: 0, filePage: 0 };
            gitPanel.hidden = false;
            gitRequest('snapshot');
        }
        function closeIDEGit() {
            gitView = null;
            gitPanel.hidden = true;
            gitBody.replaceChildren();
        }
        document.getElementById('ide-git-back').onclick = () => {
            if (gitView?.authorForm) {
                gitView.authorForm = null;
                renderIDEGit();
            } else if (gitView?.detail || gitView?.form) {
                gitView.detail = null;
                gitView.form = null;
                renderIDEGit();
            } else closeIDEGit();
        };
        document.getElementById('ide-git-refresh').onclick = () => gitRequest('snapshot');

        function gitNoticeText(text, error = false) {
            gitNotice.textContent = text;
            gitNotice.dataset.error = String(error);
            gitNotice.hidden = !text;
        }

        function gitRequest(operation, git = {}, options = {}) {
            const state = gitView;
            if (!state || state.busy) return;
            state.busy = true;
            gitNoticeText(gitLabel('working'));
            renderIDEGit();
            const fields = { operation, workspace: state.workspace, path: state.workspacePrefix ? state.folder : state.root ?? state.folder,
                git: { page: state.page, tracked: state.filter === 'tracked_files', ...git }, text: options.text, approved: options.approved };
            ideRequest('ide_git', fields, reply => {
                if (gitView !== state) return;
                state.busy = false;
                state.installNeeded = reply.code === 'ide_git_missing';
                if (!reply.ok) {
                    gitNoticeText(reply.error, true);
                    renderIDEGit();
                    if (operation === 'merge' || operation === 'resolve') gitRequest('snapshot', {}, { retainError: reply.error });
                    return;
                }
                if (reply.snapshot) {
                    state.snapshot = reply.snapshot;
                    state.root = reply.root;
                    state.workspacePrefix = reply.workspace_prefix;
                    state.marks.clear();
                }
                if (reply.tracked) {
                    state.tracked = reply.tracked;
                    state.trackedTruncated = reply.tracked_truncated;
                }
                if (reply.repository === false) state.snapshot = null;
                gitNoticeText(options.retainError || '', Boolean(options.retainError));
                options.receive?.(reply);
                renderIDEGit();
                if (['fetch', 'pull', 'push'].includes(operation)) gitRequest('snapshot');
            });
        }

        function gitConfirm(operation, fields, label, values = {}, text) {
            ideConfirmDiscard(formatMobileText(gitLabel(label), values),
                () => gitRequest(operation, fields, { approved: true, text, receive() {
                    if (operation === 'amend') gitView.form = null;
                } }), gitLabel(operation));
        }

        function gitAction(parent, label, action, disabled = false) {
            const button = ideButton(parent, gitLabel(label), action);
            button.disabled = disabled || Boolean(gitView.busy);
            return button;
        }

        function gitOpenDiff(commit, index, path) {
            const detail = { commit, index, path };
            gitRequest(commit ? 'commit_diff' : 'diff', { commit: commit?.ID, index, paths: path ? [path] : [] }, {
                receive(reply) { gitView.detail = { ...detail, diff: reply.diff, files: reply.files || [], truncated: reply.truncated }; },
            });
        }

        function gitForm(operation, label, value = '', fields = {}) {
            gitView.form = { operation, label, value, fields };
            renderIDEGit();
            gitBody.querySelector('input')?.focus();
        }

        function renderGitForm(state) {
            const config = state.form;
            const form = activityText(gitBody, '', 'form');
            const label = activityText(form, gitLabel(config.label), 'label');
            label.htmlFor = 'ide-git-form-input';
            const input = document.createElement('input');
            input.id = label.htmlFor;
            input.className = 'form-control';
            input.required = true;
            input.value = config.value;
            input.oninput = () => { config.value = input.value; };
            form.appendChild(input);
            const submit = gitAction(form, config.operation, null);
            submit.type = 'submit';
            if (config.operation === 'commit' || config.operation === 'amend') {
                gitAction(gitActions, 'author', () => {
                    state.authorForm = { author_name: '', author_email: '' };
                    renderIDEGit();
                    gitBody.querySelector('input')?.focus();
                });
            }
            form.onsubmit = event => {
                event.preventDefault();
                const text = input.value.trim();
                if (!text || state.busy) return;
                config.value = text;
                if (config.operation === 'amend') {
                    gitConfirm('amend', {}, 'confirm_amend', {}, text);
                } else {
                    gitRequest(config.operation, config.fields, { text, receive() { state.form = null; state.detail = null; } });
                }
            };
        }

        function renderGitAuthorForm(state) {
            const draft = state.authorForm;
            const form = activityText(gitBody, '', 'form');
            activityText(form, gitLabel('author_scope'), 'p');
            for (const [key, type] of [['author_name', 'text'], ['author_email', 'email']]) {
                const label = activityText(form, gitLabel(key), 'label');
                const input = document.createElement('input');
                label.htmlFor = input.id = 'ide-git-' + key;
                input.className = 'form-control';
                input.type = type;
                input.required = true;
                input.autocomplete = 'off';
                input.value = draft[key];
                input.oninput = () => { draft[key] = input.value; };
                form.appendChild(input);
            }
            gitAction(form, 'save_author', null).type = 'submit';
            form.onsubmit = event => {
                event.preventDefault();
                gitRequest('set_author', draft, { receive() { state.authorForm = null; } });
            };
        }

        function renderGitDiff(state) {
            const detail = state.detail;
            const commit = detail.commit;
            if (commit) {
                activityText(gitBody, [commit.ShortID, commit.Date, commit.Author, commit.Subject].filter(Boolean).join(' · '), 'p');
                for (const file of detail.files) {
                    const button = ideButton(gitBody, file.Path, () => gitOpenDiff(commit, false, file.Path));
                    button.disabled = state.busy;
                    button.setAttribute('aria-pressed', String(file.Path === detail.path));
                }
                if (detail.path) gitAction(gitActions, 'all_files', () => gitOpenDiff(commit, false));
                gitAction(gitActions, 'tag', () => gitForm('tag', 'tag_name', '', { commit: commit.ID }));
            } else if (detail.path) activityText(gitBody, detail.path, 'p');
            if (detail.truncated || detail.diff?.Truncated) activityText(gitBody, gitLabel('truncated'), 'p');
            const pre = activityText(gitBody, '', 'pre');
            const lines = detail.diff?.Text?.trimEnd().split('\n') || [];
            if (!lines.length) activityText(pre, gitLabel('no_diff'));
            else for (const line of lines) {
                const node = activityText(pre, line, 'span');
                if (line.startsWith('@@')) node.className = 'git-hunk';
                else if (line.startsWith('+') && !line.startsWith('+++')) node.className = 'git-added';
                else if (line.startsWith('-') && !line.startsWith('---')) node.className = 'git-removed';
            }
        }

        function renderGitChanges(state) {
            const snapshot = state.snapshot;
            const changed = snapshot.Files || [];
            const conflicted = file => file.Status === 85;
            const unstaged = changed.filter(file => !file.Staged && !conflicted(file));
            const staged = changed.filter(file => file.Staged && !conflicted(file));
            const conflicts = changed.filter(conflicted);
            activityText(gitBody, formatMobileText(gitLabel('counts'), { worktree: unstaged.length, index: staged.length, conflicts: conflicts.length }), 'p');
            if (snapshot.FilesTruncated) activityText(gitBody, gitLabel('truncated'), 'p');
            if (snapshot.MergeInProgress) activityText(gitBody, gitLabel('merge_pending'), 'p');
            const filters = activityText(gitBody, '');
            for (const filter of ['changed_files', 'unstaged', 'staged', 'tracked_files']) {
                const button = gitAction(filters, filter, () => {
                    state.filter = filter;
                    state.filePage = 0;
                    state.marks.clear();
                    if (filter === 'tracked_files') gitRequest('snapshot');
                    else renderIDEGit();
                });
                button.setAttribute('aria-pressed', String(state.filter === filter));
            }
            const index = state.filter === 'staged';
            const tracked = state.filter === 'tracked_files';
            const changesByPath = new Map();
            for (const file of [...staged, ...unstaged, ...conflicts]) {
                if (file.Status !== 63) changesByPath.set(file.Path, file);
            }
            const files = tracked ? (state.tracked || []).map(path => changesByPath.get(path) || { Path: path, Status: 0 })
                : index ? staged : [...conflicts, ...unstaged];
            if (state.filter === 'changed_files') files.push(...staged);
            if (tracked && state.trackedTruncated) activityText(gitBody, gitLabel('truncated'), 'p');
            if (!files.length && (!tracked || state.tracked)) activityText(gitBody, gitLabel(tracked ? 'no_tracked_files' : 'no_changes'), 'p');
            const pageSize = 80;
            state.filePage = Math.min(state.filePage, Math.max(0, Math.ceil(files.length / pageSize) - 1));
            const start = state.filePage * pageSize;
            function fileRow(parent, file, basename) {
                const row = activityText(parent, '');
                row.className = 'ide-git-row';
                const status = file.Status === 0 ? 'clean' : conflicted(file) ? 'conflict' :
                    file.Status === 63 ? 'untracked' : file.Staged ? 'staged' : 'modified';
                row.dataset.status = status;
                if (!file.Status) {
                    const label = activityText(row, basename, 'span');
                    label.title = file.Path;
                    return;
                }
                const fileIndex = file.Staged;
                const markKey = JSON.stringify([fileIndex, file.Path]);
                if (!conflicted(file)) {
                    const mark = document.createElement('input');
                    mark.type = 'checkbox';
                    mark.checked = state.marks.has(markKey);
                    mark.setAttribute('aria-label', formatMobileText(gitLabel('mark'), { path: file.Path }));
                    mark.onchange = () => {
                        if (mark.checked) state.marks.add(markKey);
                        else state.marks.delete(markKey);
                        renderIDEGit();
                    };
                    row.appendChild(mark);
                }
                const path = file.OldPath ? file.OldPath + ' → ' + file.Path : file.Path;
                const name = file.OldPath ? file.OldPath + ' → ' + basename : basename;
                const button = ideButton(row, String.fromCharCode(file.Status) + '  ' + name, () => gitOpenDiff(null, fileIndex, file.Path));
                button.title = path;
                button.disabled = state.busy;
                if (conflicted(file)) {
                    const prefix = state.workspacePrefix ? state.workspacePrefix + '/' : state.root === '.' ? '' : state.root + '/';
                    if (!state.workspacePrefix || file.Path.startsWith(prefix)) {
                        const editorPath = state.workspacePrefix ? file.Path.slice(prefix.length) : prefix + file.Path;
                        gitAction(row, 'edit', () => { closeIDEGit(); loadIDEPath(editorPath); });
                    }
                    gitAction(row, 'resolve', () => gitRequest('resolve', { paths: [file.Path] }));
                } else {
                    gitAction(row, fileIndex ? 'unstage' : 'stage', () => gitRequest(fileIndex ? 'unstage' : 'stage', { index: fileIndex, paths: [file.Path] }));
                }
            }
            renderGitTree(gitBody, buildGitTree(files.slice(start, start + pageSize)), state, fileRow);
            if (files.length > pageSize) {
                const pages = activityText(gitBody, '');
                const size = Math.min(start + pageSize, files.length);
                activityText(pages, formatMobileText(gitLabel('file_page'), { first: start + 1, last: size, total: files.length }), 'span');
                const move = step => {
                    state.filePage += step;
                    gitBody.scrollTop = 0;
                    renderIDEGit();
                };
                gitAction(pages, 'previous', () => move(-1), start === 0);
                gitAction(pages, 'next', () => move(1), size === files.length);
            }
            const selection = fileIndex => Array.from(state.marks, value => JSON.parse(value))
                .filter(([staged]) => staged === fileIndex).map(([, path]) => path);
            gitAction(gitActions, 'diff', () => gitOpenDiff(null, index));
            gitAction(gitActions, 'stage', () => gitRequest('stage', { paths: selection(false) }), !selection(false).length);
            gitAction(gitActions, 'unstage', () => gitRequest('unstage', { index: true, paths: selection(true) }), !selection(true).length);
            gitAction(gitActions, 'discard', () => gitConfirm('discard', { paths: selection(false) }, 'confirm_discard'), !selection(false).length);
            gitAction(gitActions, 'commit', () => gitForm('commit', 'commit_message'), Boolean(conflicts.length));
            gitAction(gitActions, 'stage_all', () => gitRequest('stage_all'), !unstaged.length || Boolean(conflicts.length));
            gitAction(gitActions, 'unstage_all', () => gitRequest('unstage_all'), !staged.length || Boolean(conflicts.length));
            gitAction(gitActions, 'amend', () => gitForm('amend', 'commit_message', snapshot.LastSubject), !snapshot.Head || Boolean(conflicts.length));
            if (!state.workspacePrefix) {
                gitAction(gitActions, 'ignore', () => { closeIDEGit(); loadIDEPath((state.root === '.' ? '' : state.root + '/') + '.gitignore'); });
            }
        }

        function buildGitTree(files) {
            const root = { folders: new Map(), files: [] };
            for (const file of files) {
                const parts = file.Path.split('/');
                const name = parts.pop();
                let parent = root;
                let path = '';
                for (const part of parts) {
                    path = path ? path + '/' + part : part;
                    if (!parent.folders.has(part)) parent.folders.set(part, { path, folders: new Map(), files: [] });
                    parent = parent.folders.get(part);
                }
                parent.files.push({ file, name });
            }
            return root;
        }

        function renderGitTree(parent, tree, state, fileRow) {
            for (const [name, folder] of tree.folders) {
                const row = activityText(parent, '');
                row.className = 'ide-git-row ide-git-folder';
                const open = state.expanded.has(folder.path);
                const button = ideButton(row, (open ? '▾ ' : '▸ ') + name, () => {
                    if (open) state.expanded.delete(folder.path);
                    else state.expanded.add(folder.path);
                    renderIDEGit();
                });
                button.title = folder.path;
                button.setAttribute('aria-expanded', String(open));
                if (open) {
                    const children = activityText(parent, '');
                    children.className = 'ide-git-children';
                    renderGitTree(children, folder, state, fileRow);
                }
            }
            for (const { file, name } of tree.files) fileRow(parent, file, name);
        }

        function renderGitHistory(state) {
            activityText(gitBody, formatMobileText(gitLabel('history_page'), { page: state.page + 1 }), 'p');
            const commits = state.snapshot.Commits || [];
            if (!commits.length) activityText(gitBody, gitLabel('no_commits'), 'p');
            for (const commit of commits) {
                const row = activityText(gitBody, '');
                row.className = 'ide-git-row';
                const label = [commit.ShortID, commit.Date, commit.Tags, commit.Subject].filter(Boolean).join(' · ');
                const button = ideButton(row, label, () => gitOpenDiff(commit, false));
                button.title = label;
                button.disabled = state.busy;
            }
            const changePage = step => {
                const page = state.page + step;
                gitRequest('snapshot', { page }, { receive() { state.page = page; } });
            };
            gitAction(gitActions, 'previous', () => changePage(-1), state.page === 0);
            gitAction(gitActions, 'next', () => changePage(1), !state.snapshot.MoreHistory);
        }

        function renderGitBranches(state) {
            const branches = state.snapshot.Branches || [];
            if (!branches.length) activityText(gitBody, gitLabel('no_branches'), 'p');
            for (const branch of branches) {
                const row = activityText(gitBody, '');
                row.className = 'ide-git-row ide-git-branch';
                activityText(row, (branch.Current ? '✓ ' : '') + branch.Name, 'span');
                if (branch.Current) continue;
                for (const action of ['checkout', 'merge', 'delete_branch']) {
                    gitAction(row, action, () => gitConfirm(action, { branch: branch.Name }, 'confirm_' + action, { branch: branch.Name }));
                }
            }
            gitAction(gitActions, 'branch', () => gitForm('branch', 'branch_name'));
            if (state.snapshot.MergeInProgress) gitAction(gitActions, 'abort_merge', () => gitConfirm('abort_merge', {}, 'confirm_abort_merge'));
        }

        function renderGitRemote(state) {
            const snapshot = state.snapshot;
            activityText(gitBody, snapshot.Remote || gitLabel('remote_unset'), 'p');
            activityText(gitBody, snapshot.HasRemoteCounts
                ? formatMobileText(gitLabel('remote_counts'), { ahead: snapshot.Ahead, behind: snapshot.Behind })
                : gitLabel('remote_unfetched'), 'p');
            gitAction(gitBody, 'configure', () => gitRequest('remote_settings', {}, { receive(reply) {
                const value = String(++ideRequestSequence);
                ideRequests.set(value, result => {
                    if (gitView !== state) return;
                    if (result.ok && !result.cancelled) gitRequest('snapshot');
                    else if (!result.ok) gitNoticeText(result.error, true);
                });
                window.ReactNativeWebView?.postMessage(JSON.stringify({ type: '_ide_git_remote_form', value,
                    workspace: state.workspace, path: state.workspacePrefix ? state.folder : state.root, page: state.page, remote: reply.remote }));
            } }));
            const fields = { remote: snapshot.Remote, branch: snapshot.Branch };
            gitAction(gitBody, 'fetch', () => gitRequest('fetch', fields), !fields.remote);
            gitAction(gitBody, 'pull', () => gitRequest('pull', fields), !fields.remote || !fields.branch);
            gitAction(gitBody, 'push', () => gitConfirm('push', fields, 'confirm_push', fields), !fields.remote || !fields.branch);
        }

        function installIDEGit() {
            const state = gitView;
            state.busy = true;
            gitNoticeText(gitLabel('working'));
            renderIDEGit();
            const value = String(++ideRequestSequence);
            ideRequests.set(value, result => {
                if (gitView !== state) return;
                state.busy = false;
                if (result.ok) gitRequest('snapshot');
                else {
                    gitNoticeText(result.error, true);
                    renderIDEGit();
                }
            });
            window.ReactNativeWebView?.postMessage(JSON.stringify({ type: '_ide_git_install', value }));
        }

        function renderIDEGit() {
            const state = gitView;
            if (!state) return;
            const scroll = gitBody.scrollTop;
            gitBody.replaceChildren();
            gitActions.replaceChildren();
            gitTabs.replaceChildren();
            document.getElementById('ide-git-refresh').disabled = state.busy;
            document.getElementById('ide-git-location').textContent = [state.root || state.folder,
                state.snapshot?.Branch || (state.snapshot?.Head ? state.snapshot.Head.slice(0, 8) : '')].filter(Boolean).join(' · ');
            if (!state.snapshot) {
                if (state.installNeeded) gitAction(gitActions, 'install', installIDEGit);
                else if (!state.busy && gitNotice.dataset.error !== 'true') {
                    activityText(gitBody, gitLabel('no_repo'), 'p');
                    gitAction(gitActions, 'init', () => gitConfirm('init', {}, 'confirm_init'));
                }
                return;
            }
            for (const tab of ['changes', 'history', 'branches', 'remote']) {
                const button = gitAction(gitTabs, tab, () => {
                    state.detail = null;
                    state.form = null;
                    state.authorForm = null;
                    state.tab = tab;
                    gitBody.scrollTop = 0;
                    renderIDEGit();
                });
                button.setAttribute('role', 'tab');
                button.setAttribute('aria-selected', String(tab === state.tab));
            }
            if (state.authorForm) renderGitAuthorForm(state);
            else if (state.form) renderGitForm(state);
            else if (state.detail) renderGitDiff(state);
            else ({ changes: renderGitChanges, history: renderGitHistory, branches: renderGitBranches, remote: renderGitRemote })[state.tab](state);
            gitBody.scrollTop = scroll;
        }
`;
