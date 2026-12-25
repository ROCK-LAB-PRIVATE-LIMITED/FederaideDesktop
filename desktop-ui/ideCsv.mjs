export const ideCSVCode = String.raw`
function parseCSV(text, separator = ',') {
    const bom = text.startsWith('\uFEFF') ? '\uFEFF' : '';
    text = text.slice(bom.length).replace(/\r\n/g, '\n');
    const rows = [];
    let row = [], cell = '', quoted = false, closed = false;
    for (let index = 0; index < text.length; index++) {
        const character = text[index];
        if (quoted) {
            if (character === '"' && text[index + 1] === '"') {
                cell += '"'; index++;
            } else if (character === '"') {
                quoted = false; closed = true;
            } else cell += character;
        } else if (character === separator || character === '\n') {
            row.push(cell); cell = ''; closed = false;
            if (character === '\n') { rows.push(row); row = []; }
        } else if (character === '"' && !cell && !closed) {
            quoted = true;
        } else {
            if (closed || character === '"') return null;
            cell += character;
        }
    }
    if (quoted) return null;
    if (cell || row.length || closed) rows.push([...row, cell]);
    return { rows, bom, trailing: text.endsWith('\n') };
}

function encodeCSV(table) {
    return table.bom + table.rows.map(row => row.map(cell =>
        /[",\r\n]/.test(cell) || (!cell && row.length === 1) ? '"' + cell.replace(/"/g, '""') + '"' : cell
    ).join(',')).join('\n') + (table.trailing && table.rows.length ? '\n' : '');
}
        function ideCSVColumns(rows) {
            return rows.reduce((maximum, row) => Math.max(maximum, row.length), 1);
        }

        function commitIDEGrid(file) {
            setIDEDraft(file, encodeCSV(file.csv));
        }

        function editIDECsvStructure(file, action) {
            file.csvUndo.push(file.draft);
            while (file.csvUndo.length > ideLimit('csv_undo', 25)) file.csvUndo.shift();
            file.csvRedo.length = 0;
            action();
            commitIDEGrid(file);
            renderIDEGrid(file);
        }

        function undoIDEGrid(file, redo = false) {
            const from = redo ? file.csvRedo : file.csvUndo;
            const to = redo ? file.csvUndo : file.csvRedo;
            if (!from.length) return;
            to.push(file.draft);
            const text = from.pop();
            file.csv = parseCSV(text);
            setIDEDraft(file, text);
            renderIDEGrid(file);
        }

        function ideColumnName(index) {
            let name = '';
            for (let value = index + 1; value; value = Math.floor((value - 1) / 26)) {
                name = String.fromCharCode(65 + (value - 1) % 26) + name;
            }
            return name;
        }

        function renderIDEGrid(file) {
            const grid = file.grid;
            if (!file.sheet) {
                const readOnly = Boolean(file.diffRows);
                const { addSection } = createIDERibbon(grid);
                const home = addSection(ideLabels.home);
                const edit = addSection(ideLabels.edit);
                const data = readOnly ? null : addSection(ideLabels.sheet_data);
                let undo, redo, addRow, addColumn, removeRow, removeColumn;
                if (readOnly) {
                    ideButton(home, ideLabels.editor, file.exitDiff);
                } else {
                    ideButton(home, ideLabels.save, () => saveIDEFileDraft(file));
                    ideButton(home, ideLabels.source, () => showIDEFileMode(file, 'source'));
                    ideButton(home, ideLabels.changes, () => showIDEFileMode(file, 'diff'));
                    ideButton(home, ideLabels.workspace_actions, () => openIDEFileActions(file.path, false, true));
                    ideButton(edit, ideLabels.find, () => { file.search.hidden = false; file.needle.focus(); });
                    undo = ideButton(edit, ideLabels.undo, () => undoIDEGrid(file));
                    redo = ideButton(edit, ideLabels.redo, () => undoIDEGrid(file, true));
                }

                const formula = activityText(grid, '', 'label');
                formula.className = 'ide-formula';
                const address = activityText(formula, '', 'span');
                const field = activityText(formula, '', 'textarea');
                field.rows = 1;
                field.readOnly = readOnly;
                field.spellcheck = false;
                field.setAttribute('aria-label', ideLabels.cell_value);
                field.placeholder = ideLabels.cell_value;
                const viewport = activityText(grid, '');
                viewport.className = 'ide-grid-viewport';
                viewport.tabIndex = 0;
                viewport.setAttribute('role', 'grid');
                viewport.setAttribute('aria-label', ideLabels.csv);
                const surface = activityText(viewport, '');
                surface.className = 'ide-grid-surface';
                const handle = document.createElement('span');
                handle.className = 'ide-range-handle';
                handle.setAttribute('aria-hidden', 'true');

                const cellWidth = 132, rowHeight = 36, gutter = 46;
                let cells = [], frame = 0, drag = null;
                const active = () => file.sheetSelection ||= { row: 0, col: 0, endRow: 0, endCol: 0 };
                const rows = () => file.csv.rows;
                const width = () => ideCSVColumns(rows());
                const height = () => Math.max(1, rows().length);

                function select(row, col, extend = false, reveal = false) {
                    row = Math.max(0, Math.min(height() - 1, row));
                    col = Math.max(0, Math.min(width() - 1, col));
                    if (!extend) file.sheetSelection = { row, col, endRow: row, endCol: col };
                    else Object.assign(active(), { endRow: row, endCol: col });
                    if (reveal) {
                        const left = gutter + col * cellWidth, top = (row + 1) * rowHeight;
                        if (left < viewport.scrollLeft + gutter) viewport.scrollLeft = left - gutter;
                        else if (left + cellWidth > viewport.scrollLeft + viewport.clientWidth) viewport.scrollLeft = left + cellWidth - viewport.clientWidth;
                        if (top < viewport.scrollTop + rowHeight) viewport.scrollTop = top - rowHeight;
                        else if (top + rowHeight > viewport.scrollTop + viewport.clientHeight) viewport.scrollTop = top + rowHeight - viewport.clientHeight;
                    }
                    if (reveal) paint();
                    else mark();
                }

                function range() {
                    const { row, col, endRow, endCol } = active();
                    return { top: Math.min(row, endRow), left: Math.min(col, endCol),
                        bottom: Math.max(row, endRow), right: Math.max(col, endCol) };
                }

                function mark() {
                    const { row, col, endRow, endCol } = active();
                    const { top, left, bottom, right } = range();
                    const start = ideColumnName(col) + (row + 1), end = ideColumnName(endCol) + (endRow + 1);
                    address.textContent = start === end ? start : start + ':' + end;
                    if (document.activeElement !== field) field.value = rows()[row]?.[col] ?? '';
                    for (const cell of cells) {
                        const within = cell.row >= top && cell.row <= bottom && cell.col >= left && cell.col <= right;
                        cell.node.classList.toggle('is-range', within);
                        cell.node.classList.toggle('is-active', cell.row === row && cell.col === col);
                        cell.node.setAttribute('aria-selected', String(within));
                        cell.node.classList.toggle('is-corner', cell.row === bottom && cell.col === right);
                    }
                    const corner = cells.find(cell => cell.row === bottom && cell.col === right)?.node;
                    if (corner && handle.parentNode !== corner) corner.appendChild(handle);
                    if (readOnly) return;
                    undo.disabled = !file.csvUndo.length;
                    redo.disabled = !file.csvRedo.length;
                    removeRow.disabled = !rows().length;
                    removeColumn.disabled = width() < 2;
                    addRow.disabled = rows().length >= ideLimit('csv_rows', 10000);
                    addColumn.disabled = width() >= ideLimit('csv_columns', 500);
                }

                function paint() {
                    const columns = width(), count = height();
                    const selection = active();
                    selection.row = Math.min(selection.row, count - 1);
                    selection.endRow = Math.min(selection.endRow, count - 1);
                    selection.col = Math.min(selection.col, columns - 1);
                    selection.endCol = Math.min(selection.endCol, columns - 1);
                    surface.style.width = gutter + columns * cellWidth + 'px';
                    surface.style.height = rowHeight + count * rowHeight + 'px';
                    viewport.setAttribute('aria-colcount', String(columns));
                    viewport.setAttribute('aria-rowcount', String(count));
                    const x = viewport.scrollLeft, y = viewport.scrollTop;
                    const firstRow = Math.max(0, Math.floor(y / rowHeight) - 2);
                    const firstCol = Math.max(0, Math.floor(x / cellWidth) - 1);
                    const lastRow = Math.min(count, Math.ceil((y + viewport.clientHeight) / rowHeight) + 2);
                    const lastCol = Math.min(columns, Math.ceil((x + viewport.clientWidth) / cellWidth) + 1);
                    const content = document.createDocumentFragment();
                    cells = [];
                    function tile(text, type, left, top, w) {
                        const node = activityText(content, text);
                        node.className = 'ide-grid-tile ' + type;
                        Object.assign(node.style, { left: left + 'px', top: top + 'px', width: w + 'px' });
                        return node;
                    }
                    for (let row = firstRow; row < lastRow; row++) {
                        const top = (row + 1) * rowHeight;
                        const [sign, old, next] = file.diffRows?.[row] || [' ', '', row + 1];
                        const change = ideChangeClass(sign);
                        for (let col = firstCol; col < lastCol; col++) {
                            const node = tile(rows()[row]?.[col] ?? '', 'ide-grid-cell', gutter + col * cellWidth, top, cellWidth);
                            if (change) node.classList.add(change);
                            node.dataset.row = row;
                            node.dataset.col = col;
                            node.setAttribute('role', 'gridcell');
                            node.setAttribute('aria-label', formatMobileText(ideLabels.cell, { row: row + 1, column: ideColumnName(col) }));
                            cells.push({ node, row, col });
                        }
                        const number = next || old || row + 1;
                        const heading = (sign === '-' ? '−' : sign.trim()) + number;
                        const index = tile(heading, 'ide-grid-index', x, top, gutter);
                        if (change) index.classList.add(change);
                        index.setAttribute('role', 'rowheader');
                    }
                    for (let col = firstCol; col < lastCol; col++) {
                        tile(ideColumnName(col), 'ide-grid-index', gutter + col * cellWidth, y, cellWidth).setAttribute('role', 'columnheader');
                    }
                    tile('', 'ide-grid-index ide-grid-origin', x, y, gutter);
                    surface.replaceChildren(content);
                    mark();
                }

                function updateCell(text) {
                    const { row, col } = active();
                    if ((rows()[row]?.[col] ?? '') === text) return;
                    editIDECsvStructure(file, () => {
                        while (rows().length <= row) rows().push(['']);
                        while (rows()[row].length <= col) rows()[row].push('');
                        rows()[row][col] = text;
                    });
                }

                function pasteCells(text) {
                    if (text.length > ideLimit('csv_paste_chars', 1048576)) { ideNotice(ideLabels.csv_large, true); return; }
                    const { row, col } = active();
                    const pasted = (text.includes('\t') ? parseCSV(text, '\t') : null)?.rows ||
                        text.replace(/\r\n/g, '\n').split('\n').map(line => line.split('\t'));
                    const columnCount = ideCSVColumns(pasted);
                    if (row + pasted.length > ideLimit('csv_rows', 10000) || col + columnCount > ideLimit('csv_columns', 500)) {
                        ideNotice(ideLabels.csv_large, true);
                        return;
                    }
                    editIDECsvStructure(file, () => {
                        for (let offset = 0; offset < pasted.length; offset++) {
                            const index = row + offset;
                            while (rows().length <= index) rows().push(['']);
                            while (rows()[index].length < col) rows()[index].push('');
                            pasted[offset].forEach((cell, indexCol) => { rows()[index][col + indexCol] = cell; });
                        }
                    });
                    select(row + pasted.length - 1, col + columnCount - 1, true, true);
                }

                function selectedText() {
                    const { top, bottom, left, right } = range();
                    return rows().slice(top, bottom + 1).map(row =>
                        Array.from({ length: right - left + 1 }, (_, index) => {
                            const text = row[left + index] ?? '';
                            return /["\t\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
                        }).join('\t')).join('\n');
                }

                ideButton(edit, ideLabels.copy_selection, () => copyIDEText(selectedText()));
                if (!readOnly) {
                    ideButton(edit, ideLabels.paste, () => readIDEClipboard(text => {
                        if (text) pasteCells(text);
                    }));
                    addRow = ideButton(data, ideLabels.add_row, () => {
                        editIDECsvStructure(file, () => rows().push(Array(width()).fill('')));
                        select(rows().length - 1, active().col, false, true);
                    });
                    addColumn = ideButton(data, ideLabels.add_column, () => {
                        const count = width();
                        editIDECsvStructure(file, () => {
                            if (!rows().length) rows().push(['']);
                            for (const row of rows()) while (row.length <= count) row.push('');
                        });
                        select(active().row, count, false, true);
                    });
                    removeRow = ideButton(data, ideLabels.remove_row, () => {
                        const row = active().row;
                        ideConfirmDiscard(formatMobileText(ideLabels.remove_row_number, { row: row + 1 }),
                            () => editIDECsvStructure(file, () => rows().splice(row, 1)), ideLabels.delete);
                    });
                    removeColumn = ideButton(data, ideLabels.remove_column, () => {
                        const col = active().col;
                        ideConfirmDiscard(formatMobileText(ideLabels.remove_column_number, { column: ideColumnName(col) }),
                            () => editIDECsvStructure(file, () => {
                                for (const row of rows()) { row.splice(col, 1); if (!row.length) row.push(''); }
                            }), ideLabels.delete);
                    });
                }

                viewport.onscroll = () => {
                    if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(); });
                };
                viewport.onclick = event => {
                    const tile = event.target.closest('.ide-grid-cell');
                    if (tile && !drag && event.target !== handle) {
                        select(Number(tile.dataset.row), Number(tile.dataset.col), event.shiftKey);
                    }
                };
                viewport.ondblclick = event => {
                    if (event.target.closest('.ide-grid-cell')) field.focus();
                };
                viewport.onpointerdown = event => {
                    const tile = event.target.closest('.ide-grid-cell');
                    if (!tile || event.button !== 0) return;
                    const onHandle = event.target === handle;
                    if (!onHandle && event.pointerType !== 'mouse') return;
                    if (!onHandle) select(Number(tile.dataset.row), Number(tile.dataset.col), event.shiftKey);
                    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
                    viewport.setPointerCapture(event.pointerId);
                    event.preventDefault();
                    viewport.focus({ preventScroll: true });
                    drag.frame = requestAnimationFrame(dragRange);
                };
                function dragRange() {
                    if (!drag) return;
                    const box = viewport.getBoundingClientRect();
                    const x = drag.x - box.left, y = drag.y - box.top;
                    if (x < gutter) viewport.scrollLeft -= 16;
                    if (x > box.width - 18) viewport.scrollLeft += 16;
                    if (y < rowHeight) viewport.scrollTop -= 12;
                    if (y > box.height - 18) viewport.scrollTop += 12;
                    select(Math.floor((Math.max(rowHeight, y) + viewport.scrollTop) / rowHeight) - 1,
                        Math.floor((Math.max(gutter, x) + viewport.scrollLeft - gutter) / cellWidth), true);
                    drag.frame = requestAnimationFrame(dragRange);
                }
                viewport.onpointermove = event => {
                    if (drag?.id === event.pointerId) Object.assign(drag, { x: event.clientX, y: event.clientY });
                };
                viewport.onpointerup = viewport.onpointercancel = viewport.onlostpointercapture = event => {
                    if (drag?.id !== event.pointerId) return;
                    cancelAnimationFrame(drag.frame);
                    drag = null;
                };
                viewport.oncopy = event => {
                    event.clipboardData.setData('text/plain', selectedText());
                    event.preventDefault();
                };
                if (!readOnly) viewport.onpaste = event => {
                    if (!event.clipboardData.types.includes('text/plain')) return;
                    const text = event.clipboardData.getData('text/plain');
                    if (!text) return;
                    event.preventDefault();
                    pasteCells(text);
                };
                viewport.onkeydown = event => {
                    const movement = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
                    if (movement) {
                        const { endRow, endCol } = active();
                        select(endRow + movement[0], endCol + movement[1], event.shiftKey, true);
                    } else if (event.key === 'Enter') field.focus();
                    else return;
                    event.preventDefault();
                };
                if (!readOnly) field.onchange = () => updateCell(field.value);
                if (!readOnly) field.onkeydown = event => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        field.blur();
                        select(active().row + 1, active().col, false, true);
                        viewport.focus({ preventScroll: true });
                    }
                };
                file.sheet = { paint, select };
            }
            file.sheet.paint();
        }

`;
