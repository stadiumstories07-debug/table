



//Table Code
const CONFIG = {
    SELECTION_MARGIN: 20,
    ROW_SELECT_ZONE: 30,
    COL_SELECT_ZONE: 30,
    MIN_ROW_HEIGHT: 30,
    MIN_COL_WIDTH: 40,
    MAX_ROWS: 100,
    MAX_COLS: 50,
    DEFAULT_ROW_HEIGHT: 80,
    DEFAULT_COL_WIDTH: 150,
    RENDER_DEBOUNCE_MS: 16, // ~60fps
    DEFAULT_BORDER_COLOR: '#cbd5e1',
    DEFAULT_BORDER_WIDTH: 1
};


// 2. CANVAS VALIDATION & SAFETY WRAPPER

function validateCanvas() {
    if (typeof canvas === 'undefined' || !canvas) {
        console.error('[Table] Canvas not found! Table functionality disabled.');
        return false;
    }
    return true;
}


// Debounced render function
let renderTimeout = null;
function safeRender() {
    if (!validateCanvas()) return;

    if (renderTimeout) {
        clearTimeout(renderTimeout);
    }

    renderTimeout = setTimeout(() => {
        try {
            canvas.requestRenderAll();
        } catch (error) {
            console.error('[Table] Render error:', error);
        }
    }, CONFIG.RENDER_DEBOUNCE_MS);
}



// 4. UTILITY FUNCTIONS

function safeRemove(obj) {
    if (!validateCanvas() || !obj) return;
    try {
        canvas.remove(obj);
    } catch (error) {
        console.error('[Table] Remove error:', error);
    }
}

function safeAdd(obj) {
    if (!validateCanvas() || !obj) return;
    try {
        canvas.add(obj);
    } catch (error) {
        console.error('[Table] Add error:', error);
    }
}


// 5. SELECTION FUNCTIONS

// function resetTableSelection() {
//     const state = window.tableConfig.tableSelectionState;

//     if (state.table) {
//         const table = state.table;

//         if (!table || !table.cells) {
//             console.warn('[Table] Invalid table in selection state');
//             state.table = null;
//             return;
//         }

//         const customBorderColor = table.wrapper?._customBorderColor || CONFIG.DEFAULT_BORDER_COLOR;
//         const customBorderWidth = table.wrapper?._customBorderWidth ?? CONFIG.DEFAULT_BORDER_WIDTH;

//         table.isSelected = false;

//         if (table.wrapper) {
//             try {
//                 table.wrapper.set({
//                     stroke: 'transparent',
//                     strokeWidth: 0,
//                     fill: 'transparent'
//                 });
//             } catch (error) {
//                 console.error('[Table] Error resetting wrapper:', error);
//             }
//         }

//         if (table.selectedCell) {
//             if (table.selectedCell.rect) {
//                 table.selectedCell.rect.set({
//                     stroke: customBorderColor,
//                     strokeWidth: customBorderWidth
//                 });
//             }
//             if (table.selectedCell.text) {
//                 table.selectedCell.text.set({ selectable: false });
//             }
//         }

//         // Safe cell iteration
//         if (Array.isArray(table.cells)) {
//             table.cells.forEach(row => {
//                 if (Array.isArray(row)) {
//                     row.forEach(cell => {
//                         if (cell && cell.rect) {
//                             cell.rect.set({
//                                 stroke: customBorderColor,
//                                 strokeWidth: customBorderWidth
//                             });
//                         }
//                     });
//                 }
//             });
//         }

//         if (state.selectionRect) {
//             safeRemove(state.selectionRect);
//         }
//     }

//     state.table = null;
//     state.selectedRow = -1;
//     state.selectedCol = -1;
//     state.selectedCell = null;
//     state.selectionRect = null;
//     state.multiSelectedCells = [];

//     safeRender();
// }

function resetTableSelection() {
    const state = window.tableConfig.tableSelectionState;
    if (state.table) {
        const table = state.table;
        if (!table || !table.cells) {
            console.warn('[Table] Invalid table in selection state');
            state.table = null;
            return;
        }
        if (table.cells) {
            table.cells.flat().forEach(cell => {
                if (cell && cell.isEditing && cell.text) {
                    try {
                        if (cell.text.isEditing) cell.text.exitEditing();
                        cell.text.set({ editable: false, selectable: false });
                        cell.isEditing = false;
                    } catch (e) { }
                }
            });
        }
        const customBorderColor = table.wrapper?._customBorderColor || CONFIG.DEFAULT_BORDER_COLOR;
        const customBorderWidth = table.wrapper?._customBorderWidth ?? CONFIG.DEFAULT_BORDER_WIDTH;
        table.isSelected = false;
        if (table.wrapper) {
            try {
                table.wrapper.set({ stroke: 'transparent', strokeWidth: 0, fill: 'transparent' });
            } catch (error) {
                console.error('[Table] Error resetting wrapper:', error);
            }
        }
        if (table.selectedCell && table.selectedCell.rect) {
            table.selectedCell.rect.set({ stroke: customBorderColor, strokeWidth: customBorderWidth });
        }
        if (table.selectedCell && table.selectedCell.text) {
            table.selectedCell.text.set({ selectable: false });
        }
        if (Array.isArray(table.cells)) {
            table.cells.forEach(row => {
                if (Array.isArray(row)) {
                    row.forEach(cell => {
                        if (cell && cell.rect) {
                            cell.rect.set({ stroke: customBorderColor, strokeWidth: customBorderWidth });
                        }
                    });
                }
            });
        }
        if (state.selectionRect) {
            safeRemove(state.selectionRect);
        }
        state.multiSelectedCells.forEach(({ row, col }) => {
            const cell = table.cells?.[row]?.[col];
            if (cell?.rect) cell.rect.set({ stroke: customBorderColor, strokeWidth: customBorderWidth });
        });
    }
    state.table = null;
    state.selectedRow = -1;
    state.selectedCol = -1;
    state.selectedCell = null;
    state.selectionRect = null;
    state.multiSelectedCells = [];
    safeRender();
}

function clearHoverPreview() {
    if (window.tableConfig.hoverPreview) {
        safeRemove(window.tableConfig.hoverPreview);
        window.tableConfig.hoverPreview = null;
        safeRender();
    }
}

function findTableAtPoint(x, y) {
    if (!window.tableConfig || !Array.isArray(window.tableConfig.allTables)) {
        return null;
    }

    for (let table of window.tableConfig.allTables) {
        if (!table || typeof table.getTotalWidth !== 'function') {
            continue;
        }

        try {
            const left = table.x;
            const right = table.x + table.getTotalWidth();
            const top = table.y;
            const bottom = table.y + table.getTotalHeight();

            if (x >= left - 20 && x <= right + 20 &&
                y >= top - 20 && y <= bottom + 20) {
                return table;
            }
        } catch (error) {
            console.error('[Table] Error in findTableAtPoint:', error);
            continue;
        }
    }
    return null;
}

function determineSelectionType(table, pointer) {
    if (!table || !pointer) {
        return { type: 'table' };
    }

    const x = pointer.x;
    const y = pointer.y;

    try {
        const tableLeft = table.x;
        const tableRight = table.x + table.getTotalWidth();
        const tableTop = table.y;
        const tableBottom = table.y + table.getTotalHeight();

        let rowIndex = -1;
        let colIndex = -1;

        // Find row
        for (let r = 0; r < table.rows; r++) {
            const rowTop = table.getRowTopY(r);
            const rowBottom = table.getRowBottomY(r);
            if (y >= rowTop && y < rowBottom) {
                rowIndex = r;
                break;
            }
        }

        // Find column
        for (let c = 0; c < table.cols; c++) {
            const colLeft = table.getColLeftX(c);
            const colRight = table.getColRightX(c);
            if (x >= colLeft && x < colRight) {
                colIndex = c;
                break;
            }
        }

        // Outside table = table selection (for moving)
        if (x < tableLeft - CONFIG.SELECTION_MARGIN || x > tableRight + CONFIG.SELECTION_MARGIN ||
            y < tableTop - CONFIG.SELECTION_MARGIN || y > tableBottom + CONFIG.SELECTION_MARGIN) {
            return { type: 'table' };
        }

        // Left margin zone = row selection
        if (x >= tableLeft - CONFIG.ROW_SELECT_ZONE && x < tableLeft && rowIndex !== -1) {
            return { type: 'row', row: rowIndex };
        }

        // Top margin zone = column selection
        if (y >= tableTop - CONFIG.COL_SELECT_ZONE && y < tableTop && colIndex !== -1) {
            return { type: 'column', col: colIndex };
        }

        // Inside table but no row/col found = table selection
        if (rowIndex === -1 || colIndex === -1) {
            return { type: 'table' };
        }

        // Default = cell selection
        return { type: 'cell', row: rowIndex, col: colIndex };
    } catch (error) {
        console.error('[Table] Error in determineSelectionType:', error);
        return { type: 'table' };
    }
}

function selectCell(table, row, col) {
    if (!table || !table.cells || !table.cells[row] || !table.cells[row][col]) {
        console.error('[Table] Invalid cell selection:', row, col);
        return;
    }

    resetTableSelection();

    const state = window.tableConfig.tableSelectionState;
    state.table = table;
    state.selectedRow = row;
    state.selectedCol = col;
    state.selectedCell = table.cells[row][col];

    if (state.selectedCell.rect) {
        state.selectedCell.rect.set({
            stroke: '#3b82f6',
            strokeWidth: 2
        });
    }

    if (table.wrapper && validateCanvas()) {
        canvas.setActiveObject(table.wrapper);
    }

    safeRender();
}

function selectRow(table, row) {
    if (!table || row < 0 || row >= table.rows) {
        console.error('[Table] Invalid row selection:', row);
        return;
    }

    resetTableSelection();

    const state = window.tableConfig.tableSelectionState;
    state.table = table;
    state.selectedRow = row;
    state.selectedCol = -1;

    try {
        const rowRect = new fabric.Rect({
            left: table.getColLeftX(0),
            top: table.getRowTopY(row),
            width: table.getTotalWidth(),
            height: table.rowHeights[row],
            fill: 'rgba(59, 130, 246, 0.15)',
            stroke: '#3b82f6',
            strokeWidth: 2,
            selectable: false,
            evented: false
        });

        state.selectionRect = rowRect;
        safeAdd(rowRect);

        if (table.wrapper && validateCanvas()) {
            canvas.setActiveObject(table.wrapper);
        }

        safeRender();
    } catch (error) {
        console.error('[Table] Error selecting row:', error);
    }
}

function selectColumn(table, col) {
    if (!table || col < 0 || col >= table.cols) {
        console.error('[Table] Invalid column selection:', col);
        return;
    }

    resetTableSelection();

    const state = window.tableConfig.tableSelectionState;
    state.table = table;
    state.selectedRow = -1;
    state.selectedCol = col;

    try {
        const colRect = new fabric.Rect({
            left: table.getColLeftX(col),
            top: table.getRowTopY(0),
            width: table.colWidths[col],
            height: table.getTotalHeight(),
            fill: 'rgba(59, 130, 246, 0.15)',
            stroke: '#3b82f6',
            strokeWidth: 2,
            selectable: false,
            evented: false
        });

        state.selectionRect = colRect;
        safeAdd(colRect);

        if (table.wrapper && validateCanvas()) {
            canvas.setActiveObject(table.wrapper);
        }

        safeRender();
    } catch (error) {
        console.error('[Table] Error selecting column:', error);
    }
}

function selectTable(table) {
    if (!table) {
        console.error('[Table] Invalid table selection');
        return;
    }

    resetTableSelection();

    const state = window.tableConfig.tableSelectionState;
    state.table = table;
    table.isSelected = true;

    // Visual feedback: Show blue dashed border
    if (table.wrapper) {
        table.wrapper.set({
            stroke: '#3b82f6',
            strokeWidth: 2,
            strokeDashArray: [5, 5],
            fill: 'transparent',
            hasControls: false,
            hasBorders: false
        });

        if (validateCanvas()) {
            canvas.setActiveObject(table.wrapper);
        }
    }

    safeRender();
}
// ADD THIS NEW FUNCTION after selectTable
function enableTableControls(table) {
    if (table && table.wrapper) {
        table.wrapper.set({
            hasControls: true,
            hasBorders: true
        });
        safeRender();
    }
}

function showHoverPreview(table, selectionType) {
    if (!table || !selectionType) return;

    // Don't show hover preview if table is already selected (waiting for second click)
    const isTableSelected = (window.tableConfig.tableSelectionState.table === table);

    clearHoverPreview();

    let previewRect;

    try {
        // If table is already selected, show more detailed hover for cell/row/col
        if (isTableSelected) {
            switch (selectionType.type) {
                case 'row':
                    canvas.defaultCursor = 'pointer';
                    previewRect = new fabric.Rect({
                        left: table.getColLeftX(0),
                        top: table.getRowTopY(selectionType.row),
                        width: table.getTotalWidth(),
                        height: table.rowHeights[selectionType.row],
                        fill: 'rgba(59, 130, 246, 0.15)',
                        stroke: '#3b82f6',
                        strokeWidth: 1,
                        selectable: false,
                        evented: false
                    });
                    break;

                case 'column':
                    canvas.defaultCursor = 'pointer';
                    previewRect = new fabric.Rect({
                        left: table.getColLeftX(selectionType.col),
                        top: table.getRowTopY(0),
                        width: table.colWidths[selectionType.col],
                        height: table.getTotalHeight(),
                        fill: 'rgba(59, 130, 246, 0.15)',
                        stroke: '#3b82f6',
                        strokeWidth: 1,
                        selectable: false,
                        evented: false
                    });
                    break;

                case 'cell':
                    canvas.defaultCursor = 'text';
                    const cell = table.cells[selectionType.row][selectionType.col];
                    if (cell && cell.rect) {
                        cell.rect.set({
                            stroke: '#93c5fd',
                            strokeWidth: 2
                        });
                    }
                    break;

                case 'table':
                    canvas.defaultCursor = 'move';
                    break;
            }
        } else {
            // Table not selected yet, just show it's hoverable
            canvas.defaultCursor = 'pointer';
        }

        if (previewRect) {
            window.tableConfig.hoverPreview = previewRect;
            safeAdd(previewRect);
            safeRender();
        }
    } catch (error) {
        console.error('[Table] Error showing hover preview:', error);
    }
}

// 6. TABLE CREATION FUNCTION

window.createTable = function (rows, cols, design, left, top) {
    if (!validateCanvas()) {
        console.error('[Table] Cannot create table - canvas not available');
        return null;
    }

    // Input validation
    if (!rows || rows < 1 || rows > CONFIG.MAX_ROWS) {
        console.error('[Table] Invalid rows:', rows, `(must be 1-${CONFIG.MAX_ROWS})`);
        return null;
    }
    if (!cols || cols < 1 || cols > CONFIG.MAX_COLS) {
        console.error('[Table] Invalid cols:', cols, `(must be 1-${CONFIG.MAX_COLS})`);
        return null;
    }

    try {
        const table = {
            type: 'table',
            rows,
            cols,
            design: design || 'basic',
            cells: [],
            borders: {},
            left: left || canvas.width / 2,
            top: top || canvas.height / 2,
            rowHeights: Array(rows).fill(CONFIG.DEFAULT_ROW_HEIGHT),
            colWidths: Array(cols).fill(CONFIG.DEFAULT_COL_WIDTH),
            selectedCell: null,
            isSelected: false,
            baseFontSize: (typeof originalCanvasHeight !== 'undefined' ? originalCanvasHeight : 800) * 0.03,
            tableWrapper: null,
            cellPadding: 8
        };

        table.tableWidth = Math.min(canvas.width * 0.6);
        table.tableHeight = Math.min(canvas.height * 0.4);

        table.colWidths = Array(cols).fill(table.tableWidth / cols);
        table.rowHeights = Array(rows).fill(table.tableHeight / rows);
        table.tableHeight = table.rowHeights.reduce((a, b) => a + b, 0);

        const baseLeft = table.left - table.tableWidth / 2;
        const baseTop = table.top - table.tableHeight / 2;

        table.x = baseLeft;
        table.y = baseTop;

        // Helper methods
        table.getRowTopY = function (rowIndex) {
            let y = this.y;
            for (let i = 0; i < rowIndex; i++) {
                y += this.rowHeights[i];
            }
            return y;
        };

        table.getRowBottomY = function (rowIndex) {
            return this.getRowTopY(rowIndex) + this.rowHeights[rowIndex];
        };

        table.getColLeftX = function (colIndex) {
            let x = this.x;
            for (let i = 0; i < colIndex; i++) {
                x += this.colWidths[i];
            }
            return x;
        };

        table.getColRightX = function (colIndex) {
            return this.getColLeftX(colIndex) + this.colWidths[colIndex];
        };

        table.getTotalWidth = function () {
            return this.colWidths.reduce((a, b) => a + b, 0);
        };

        table.getTotalHeight = function () {
            return this.rowHeights.reduce((a, b) => a + b, 0);
        };

        // Create wrapper
        table.tableWrapper = new fabric.Rect({
            left: table.x,
            top: table.y,
            width: table.getTotalWidth(),
            height: table.getTotalHeight(),
            fill: 'transparent',
            hoverCursor: 'move',
            cursor: 'move',
            selectable: true,
            evented: true,
            originX: 'left',
            originY: 'top',
            hasControls: true,
            hasBorders: true,
            _tableRef: table,
            isTable: true,
            customType: 'table'
        });

        safeAdd(table.tableWrapper);
        table.wrapper = table.tableWrapper;

        // Create cells
        for (let r = 0; r < rows; r++) {
            table.cells[r] = [];

            for (let c = 0; c < cols; c++) {
                const x = table.getColLeftX(c);
                const y = table.getRowTopY(r);
                const cellWidth = table.colWidths[c];
                const cellHeight = table.rowHeights[r];

                let fill = 'white';
                let textColor = '#111827';
                let fontWeight = 'normal';
                const customBorderColor = table.tableWrapper?._customBorderColor || CONFIG.DEFAULT_BORDER_COLOR;
                const customBorderWidth = table.tableWrapper?._customBorderWidth ?? 3;

                if (design === 'modern') {
                    fill = r === 0 ? '#2D3748' : (r % 2 ? '#F7FAFC' : '#EDF2F7');
                    if (r === 0) {
                        textColor = '#ffffff';
                        fontWeight = 'bold';
                    }
                } else if (design === 'header' && r === 0) {
                    fill = '#e6e6e6';
                    fontWeight = 'bold';
                }

                const rect = new fabric.Rect({
                    left: x,
                    top: y,
                    width: cellWidth - 2,
                    height: cellHeight - 2,
                    fill: fill,
                    stroke: customBorderColor,
                    strokeWidth: customBorderWidth,
                    selectable: false,
                    strokeUniform: true,
                    evented: true,
                    originX: 'left',
                    originY: 'top',
                    hoverCursor: 'pointer',
                    _tableRef: table,
                    _isCell: true
                });

                const text = new fabric.Textbox('', {
                    left: x + cellWidth / 2,
                    top: y + cellHeight / 2,
                    originX: 'center',
                    originY: 'center',
                    width: Math.max(10, cellWidth - 2 - (table.cellPadding * 2)),
                    height: Math.max(10, cellHeight - 2 - (table.cellPadding * 2)),
                    padding: table.cellPadding,
                    fontSize: table.baseFontSize,
                    fill: textColor,
                    fontWeight: fontWeight,
                    textAlign: 'center',
                    editable: false,
                    selectable: false,
                    hasControls: false,
                    lockMovementX: true,
                    lockMovementY: true,
                    lockScalingX: true,
                    lockScalingY: true,
                    evented: true,
                    hoverCursor: 'text',
                    splitByGrapheme: true,
                    lineHeight: 1.2,
                    _tableRef: table,
                    _isCell: true
                });

                table.cells[r][c] = {
                    rect,
                    text,
                    row: r,
                    col: c,
                    originalFill: fill,
                    isEditing: false
                };

                safeAdd(rect);
                safeAdd(text);
            }
        }

        // Create resize handles
        table.createResizeHandles = function () {
            const handleSize = 8;

            for (let r = 1; r < this.rows; r++) {
                const y = this.getRowBottomY(r - 1);
                const x = this.x;
                const width = this.getTotalWidth();

                const handle = new fabric.Rect({
                    left: x,
                    top: y - handleSize / 2,
                    width: width,
                    height: handleSize,
                    fill: 'transparent',
                    stroke: 'transparent',
                    strokeWidth: 0,
                    selectable: false,
                    strokeUniform: true,
                    evented: true,
                    originX: 'left',
                    originY: 'top',
                    hoverCursor: 'row-resize',
                    _isResizeHandle: true,
                    _rowIndex: r,
                    _tableRef: this
                });

                this.borders[`row-${r}`] = handle;
                safeAdd(handle);
            }

            for (let c = 1; c < this.cols; c++) {
                const x = this.getColRightX(c - 1);
                const y = this.y;
                const height = this.getTotalHeight();

                const handle = new fabric.Rect({
                    left: x - handleSize / 2,
                    top: y,
                    width: handleSize,
                    height: height,
                    fill: 'transparent',
                    stroke: 'transparent',
                    strokeWidth: 0,
                    selectable: false,
                    evented: true,
                    originX: 'left',
                    originY: 'top',
                    hoverCursor: 'col-resize',
                    _isResizeHandle: true,
                    strokeUniform: true,
                    _colIndex: c,
                    _tableRef: this
                });

                this.borders[`col-${c}`] = handle;
                safeAdd(handle);
            }
        };

        table.createResizeHandles();
        function initTableKeyboardShortcuts() {
            document.addEventListener('keydown', function (e) {
                const state = window.tableConfig.tableSelectionState;

                if (!state.table) return;

                // ESC: Deselect table
                if (e.key === 'Escape') {
                    resetTableSelection();
                    canvas.discardActiveObject();
                    safeRender();
                }

                // DELETE/BACKSPACE: Delete selected row/column (with confirmation)
                if ((e.key === 'Delete' || e.key === 'Backspace') && !e.target.matches('input, textarea')) {
                    if (state.selectedRow >= 0 && state.selectedCol === -1) {
                        // Delete row (add confirmation in production)
                        console.log('Delete row:', state.selectedRow);
                    } else if (state.selectedCol >= 0 && state.selectedRow === -1) {
                        // Delete column (add confirmation in production)
                        console.log('Delete column:', state.selectedCol);
                    }
                }

                // Arrow keys: Navigate cells (when cell is selected)
                if (state.selectedRow >= 0 && state.selectedCol >= 0) {
                    const table = state.table;
                    let newRow = state.selectedRow;
                    let newCol = state.selectedCol;

                    switch (e.key) {
                        case 'ArrowUp':
                            newRow = Math.max(0, newRow - 1);
                            e.preventDefault();
                            break;
                        case 'ArrowDown':
                            newRow = Math.min(table.rows - 1, newRow + 1);
                            e.preventDefault();
                            break;
                        case 'ArrowLeft':
                            newCol = Math.max(0, newCol - 1);
                            e.preventDefault();
                            break;
                        case 'ArrowRight':
                            newCol = Math.min(table.cols - 1, newCol + 1);
                            e.preventDefault();
                            break;
                    }

                    if (newRow !== state.selectedRow || newCol !== state.selectedCol) {
                        selectCell(table, newRow, newCol);
                    }
                }
            });
        }

        // Call this once during initialization
        initTableKeyboardShortcuts();

        table.updateGeometry = function () {
            try {
                this.tableWrapper.set({
                    left: this.x,
                    top: this.y,
                    width: this.getTotalWidth(),
                    height: this.getTotalHeight()
                });

                for (let r = 0; r < this.rows; r++) {
                    for (let c = 0; c < this.cols; c++) {
                        if (!this.cells[r] || !this.cells[r][c]) continue;

                        const x = this.getColLeftX(c);
                        const y = this.getRowTopY(r);
                        const cell = this.cells[r][c];

                        if (cell.rect) {
                            cell.rect.set({
                                left: x,
                                top: y,
                                width: this.colWidths[c] - 2,
                                height: this.rowHeights[r] - 2
                            });
                        }

                        if (cell.text) {
                            cell.text.set({
                                left: x + this.colWidths[c] / 2,
                                top: y + this.rowHeights[r] / 2,
                                width: Math.max(10, this.colWidths[c] - 2 - (this.cellPadding * 2)),
                                height: Math.max(10, this.rowHeights[r] - 2 - (this.cellPadding * 2)),
                                padding: this.cellPadding
                            });
                        }
                    }
                }

                this.updateHandlePositions();

                // Update gutters if they exist
                if (this.rowGutter) {
                    this.rowGutter.set({
                        left: this.x - CONFIG.ROW_SELECT_ZONE,
                        top: this.y,
                        height: this.getTotalHeight()
                    });
                    this.rowGutter.setCoords();
                }
                if (this.colGutter) {
                    this.colGutter.set({
                        left: this.x,
                        top: this.y - CONFIG.COL_SELECT_ZONE,
                        width: this.getTotalWidth()
                    });
                    this.colGutter.setCoords();
                }

                safeRender();
            } catch (error) {
                console.error('[Table] Error in updateGeometry:', error);
            }
        };

        table.updateHandlePositions = function () {
            const handleSize = 8;

            try {
                for (let r = 1; r < this.rows; r++) {
                    const handle = this.borders[`row-${r}`];
                    if (handle) {
                        handle.set({
                            left: this.x,
                            top: this.getRowBottomY(r - 1) - handleSize / 2,
                            width: this.getTotalWidth(),
                            height: handleSize
                        });
                        handle.setCoords();
                    }
                }

                for (let c = 1; c < this.cols; c++) {
                    const handle = this.borders[`col-${c}`];
                    if (handle) {
                        handle.set({
                            left: this.getColRightX(c - 1) - handleSize / 2,
                            top: this.y,
                            width: handleSize,
                            height: this.getTotalHeight()
                        });
                        handle.setCoords();
                    }
                }
            } catch (error) {
                console.error('[Table] Error updating handle positions:', error);
            }
        };

        table.resizeRow = function (rowIndex, delta) {
            if (delta === 0 || rowIndex < 0 || rowIndex >= this.rows) return;

            try {
                const newHeight = Math.max(CONFIG.MIN_ROW_HEIGHT, this.rowHeights[rowIndex] + delta);
                this.rowHeights[rowIndex] = newHeight;
                this.updateGeometry();
            } catch (error) {
                console.error('[Table] Error resizing row:', error);
            }
        };

        table.resizeColumn = function (colIndex, delta) {
            if (delta === 0 || colIndex < 0 || colIndex >= this.cols) return;

            try {
                const newWidth = Math.max(CONFIG.MIN_COL_WIDTH, this.colWidths[colIndex] + delta);
                this.colWidths[colIndex] = newWidth;
                this.updateGeometry();
            } catch (error) {
                console.error('[Table] Error resizing column:', error);
            }
        };
        table.addRow = function () {
            this.rows++;
            const avgRowHeight = this.rowHeights.length > 0
                ? this.rowHeights.reduce((a, b) => a + b, 0) / this.rowHeights.length : 80;
            this.rowHeights.push(avgRowHeight);
            this.cells.push([]);
            const newRowIndex = this.rows - 1;

            for (let c = 0; c < this.cols; c++) {
                const x = this.getColLeftX(c);
                const y = this.getRowTopY(newRowIndex);
                const cellWidth = this.colWidths[c];
                const cellHeight = this.rowHeights[newRowIndex];

                // Inherit fill from the cell above if it exists
                let fill = (newRowIndex > 0 && this.cells[newRowIndex - 1][c])
                    ? this.cells[newRowIndex - 1][c].rect.fill
                    : 'white';

                const customBorderColor = this.tableWrapper?._customBorderColor || '#cbd5e1';
                const customBorderWidth = this.tableWrapper?._customBorderWidth ?? 1;

                // Fallback to design default if no custom fill was inherited
                if (fill === 'white' && this.design === 'modern') {
                    fill = newRowIndex % 2 ? '#F7FAFC' : '#EDF2F7';
                }

                const rect = new fabric.Rect({
                    left: x, top: y, width: cellWidth - 2, height: cellHeight - 2,
                    fill: fill, stroke: customBorderColor, strokeWidth: customBorderWidth,
                    selectable: false, evented: true, originX: 'left', originY: 'top',
                    hoverCursor: 'pointer', _tableRef: this, _isCell: true, strokeUniform: true,
                });

                const text = new fabric.Textbox('', {
                    left: x + cellWidth / 2, top: y + cellHeight / 2,
                    originX: 'center', originY: 'center',
                    width: Math.max(10, cellWidth - 2 - (this.cellPadding * 2)),
                    height: Math.max(10, cellHeight - 2 - (this.cellPadding * 2)),
                    padding: this.cellPadding, fontSize: this.baseFontSize,
                    fill: '#111827', textAlign: 'center', editable: false, selectable: false,
                    hasControls: false, lockMovementX: true, lockMovementY: true,
                    lockScalingX: true, lockScalingY: true, evented: true,
                    hoverCursor: 'text', splitByGrapheme: true, lineHeight: 1.2,
                    _tableRef: this, _isCell: true
                });

                this.cells[newRowIndex][c] = { rect, text, row: newRowIndex, col: c, originalFill: fill, isEditing: false };
                canvas.add(rect);
                canvas.add(text);
            }

            Object.values(this.borders).forEach(handle => canvas.remove(handle));
            this.borders = {};
            this.createResizeHandles();
            this.updateGeometry();
            this.tableWrapper.set({ width: this.getTotalWidth(), height: this.getTotalHeight() });
            canvas.requestRenderAll();
        };

        table.addColumn = function () {
            this.cols++;
            const avgColWidth = this.colWidths.length > 0
                ? this.colWidths.reduce((a, b) => a + b, 0) / this.colWidths.length : 150;
            this.colWidths.push(avgColWidth);

            for (let r = 0; r < this.rows; r++) {
                const c = this.cols - 1;
                const x = this.getColLeftX(c);
                const y = this.getRowTopY(r);
                const cellWidth = this.colWidths[c];
                const cellHeight = this.rowHeights[r];

                // Inherit styles from the cell to the left
                let fill = 'white';
                let textColor = '#111827';
                let fontWeight = 'normal';
                if (c > 0 && this.cells[r][c - 1]) {
                    fill = this.cells[r][c - 1].rect.fill;
                    textColor = this.cells[r][c - 1].text.fill;
                    fontWeight = this.cells[r][c - 1].text.fontWeight;
                }

                const customBorderColor = this.tableWrapper?._customBorderColor || '#cbd5e1';
                const customBorderWidth = this.tableWrapper?._customBorderWidth ?? 1;

                // Fallback to design default if no custom fill was inherited
                if (fill === 'white' && this.design === 'modern') {
                    fill = r === 0 ? '#2D3748' : (r % 2 ? '#F7FAFC' : '#EDF2F7');
                }

                const rect = new fabric.Rect({
                    left: x, top: y, width: cellWidth - 2, height: cellHeight - 2,
                    fill: fill, stroke: customBorderColor, strokeWidth: customBorderWidth,
                    selectable: false, evented: true, originX: 'left', originY: 'top',
                    hoverCursor: 'pointer', _tableRef: this, _isCell: true, strokeUniform: true,
                });

                const text = new fabric.Textbox('', {
                    left: x + cellWidth / 2, top: y + cellHeight / 2,
                    originX: 'center', originY: 'center',
                    width: Math.max(10, cellWidth - 2 - (this.cellPadding * 2)),
                    height: Math.max(10, cellHeight - 2 - (this.cellPadding * 2)),
                    padding: this.cellPadding, fontSize: this.baseFontSize,
                    fill: textColor, fontWeight: fontWeight, textAlign: 'center',
                    editable: false, selectable: false, hasControls: false,
                    lockMovementX: true, lockMovementY: true, lockScalingX: true,
                    lockScalingY: true, evented: true, hoverCursor: 'text',
                    splitByGrapheme: true, lineHeight: 1.2, _tableRef: this, _isCell: true
                });

                this.cells[r].push({ rect, text, row: r, col: c, originalFill: fill, isEditing: false });
                canvas.add(rect);
                canvas.add(text);
            }

            Object.values(this.borders).forEach(handle => canvas.remove(handle));
            this.borders = {};
            this.createResizeHandles();
            this.updateGeometry();
            this.tableWrapper.set({ width: this.getTotalWidth(), height: this.getTotalHeight() });
            canvas.requestRenderAll();
        };
        table.deleteRow = function () {
            const state = window.tableConfig.tableSelectionState;
            if (state.table !== this || state.selectedRow === -1 || this.rows <= 1) {
                showToast('Please select a row to delete. Cannot delete the last row.', 3000);
                return;
            }

            const rowIndex = state.selectedRow;

            // Remove fabric objects for the row
            if (this.cells[rowIndex]) {
                this.cells[rowIndex].forEach(cell => {
                    if (cell) {
                        if (cell.rect) canvas.remove(cell.rect);
                        if (cell.text) canvas.remove(cell.text);
                    }
                });
            }

            // Remove row from data structures
            this.cells.splice(rowIndex, 1);
            this.rowHeights.splice(rowIndex, 1);
            this.rows--;

            // Reset selection and update geometry
            resetTableSelection();
            this.updateGeometry();
            showToast('Row deleted.', 2000);
        };

        table.deleteColumn = function () {
            const state = window.tableConfig.tableSelectionState;
            if (state.table !== this || state.selectedCol === -1 || this.cols <= 1) {
                showToast('Please select a column to delete. Cannot delete the last column.', 3000);
                return;
            }

            const colIndex = state.selectedCol;

            // Remove fabric objects for the column
            for (let r = 0; r < this.rows; r++) {
                if (this.cells[r] && this.cells[r][colIndex]) {
                    const cell = this.cells[r][colIndex];
                    if (cell.rect) canvas.remove(cell.rect);
                    if (cell.text) canvas.remove(cell.text);
                }
            }

            // Remove column from data structures
            for (let r = 0; r < this.rows; r++) {
                if (this.cells[r]) {
                    this.cells[r].splice(colIndex, 1);
                }
            }
            this.colWidths.splice(colIndex, 1);
            this.cols--;

            resetTableSelection();
            this.updateGeometry();
            showToast('Column deleted.', 2000);
        };

        table.deleteTable = function () {
            try {
                const objectsToRemove = [];

                if (this.tableWrapper) objectsToRemove.push(this.tableWrapper);
                if (this.borders) {
                    objectsToRemove.push(...Object.values(this.borders).filter(h => h));
                }
                if (this.rowGutter) objectsToRemove.push(this.rowGutter);
                if (this.colGutter) objectsToRemove.push(this.colGutter);

                if (this.cells) {
                    for (let r = 0; r < this.rows; r++) {
                        if (!this.cells[r]) continue;
                        for (let c = 0; c < this.cols; c++) {
                            if (this.cells[r][c]) {
                                if (this.cells[r][c].rect) objectsToRemove.push(this.cells[r][c].rect);
                                if (this.cells[r][c].text) objectsToRemove.push(this.cells[r][c].text);
                            }
                        }
                    }
                }

                if (validateCanvas()) {
                    canvas.remove(...objectsToRemove);
                    canvas.discardActiveObject();
                }

                this.cells = [];
                this.borders = {};

                window.tableConfig.allTables = window.tableConfig.allTables.filter(t => t !== this);

                if (window.tableConfig.tableSelectionState.table === this) {
                    window.tableConfig.tableSelectionState.table = null;
                }

                resetTableSelection();

                if (typeof updateObjectToolbar === 'function') {
                    updateObjectToolbar(null);
                }
                if (typeof updateFloatingControls === 'function') {
                    updateFloatingControls(null);
                }

                safeRender();

                if (typeof saveCanvasState === 'function') {
                    saveCanvasState();
                }

            } catch (error) {
                console.error('[Table] Error deleting table:', error);
            }
        };

        // Add table to registry
        window.tableConfig.allTables.push(table);
        safeRender();

        return table;

    } catch (error) {
        console.error('[Table] Error creating table:', error);
        return null;
    }
};


// 7. EVENT CLEANUP FUNCTION

window.cleanupTableEvents = function () {
    if (!validateCanvas()) return;

    try {
        // Remove all event listeners
        canvas.off('mouse:down');
        canvas.off('mouse:move');
        canvas.off('mouse:up');
        canvas.off('selection:cleared');
        canvas.off('object:modified');
        canvas.off('mouse:dblclick');
        canvas.off('text:changed');
        canvas.off('text:editing:entered');
        canvas.off('text:editing:exited');

        // Clean up visual artifacts
        if (window.tableConfig.hoverPreview) {
            safeRemove(window.tableConfig.hoverPreview);
            window.tableConfig.hoverPreview = null;
        }

        if (window.tableConfig.tableSelectionState.selectionRect) {
            safeRemove(window.tableConfig.tableSelectionState.selectionRect);
            window.tableConfig.tableSelectionState.selectionRect = null;
        }

        // Remove all gutters
        if (Array.isArray(window.tableConfig.allTables)) {
            window.tableConfig.allTables.forEach(table => {
                if (table) {
                    if (table.rowGutter) safeRemove(table.rowGutter);
                    if (table.colGutter) safeRemove(table.colGutter);
                }
            });
        }

        window.tableConfig.isInitialized = false;
    } catch (error) {
        console.error('[Table] Error cleaning up events:', error);
    }
};


// 8. EVENT INITIALIZATION FUNCTION

// window.initializeTableEvents = function () {
//     if (!validateCanvas()) {
//         console.error('[Table] Cannot initialize - canvas not available');
//         return;
//     }

//     if (window.tableConfig.isInitialized) {
//         console.warn('[Table] Events already initialized, cleaning up first');
//         window.cleanupTableEvents();
//     }

//     try {
//         const state = window.tableConfig.tableSelectionState;
//         const resizeState = window.tableConfig.resizeState;
//         // Ensure dragState exists and use it
//         window.tableConfig.dragState = window.tableConfig.dragState || { isDragging: false, startPointer: null, table: null };
//         const dragState = window.tableConfig.dragState;


//         // Mouse Down Handler

//         canvas.on('mouse:down', function (opt) {
//             try {
//                 const pointer = canvas.getPointer(opt.e);
//                 const target = opt.target;

//                 // 1. Handle resize handles (highest priority)
//                 if (target && target._isResizeHandle) {
//                     resizeState.isResizing = true;
//                     resizeState.table = target._tableRef;

//                     if (target._rowIndex !== undefined) {
//                         resizeState.resizingType = 'row';
//                         resizeState.resizingIndex = target._rowIndex - 1;
//                     } else {
//                         resizeState.resizingType = 'col';
//                         resizeState.resizingIndex = target._colIndex - 1;
//                     }

//                     resizeState.startY = pointer.y;
//                     resizeState.startX = pointer.x;

//                     opt.e.preventDefault();
//                     opt.e.stopPropagation();
//                     return;
//                 }

//                 // 2. Find table at click point
//                 const clickedTable = findTableAtPoint(pointer.x, pointer.y);

//                 if (!clickedTable) {
//                     resetTableSelection();
//                     dragState.isDragging = false;
//                     return;
//                 }

//                 // 3. TWO-CLICK SYSTEM
//                 const isTableAlreadySelected = (state.table === clickedTable);

//                 if (!isTableAlreadySelected) {
//                     // FIRST CLICK: Select the table for dragging
//                     selectTable(clickedTable);

//                     // Prepare for dragging
//                     dragState.isDragging = true;
//                     dragState.startPointer = { x: pointer.x, y: pointer.y };
//                     dragState.origX = clickedTable.x;
//                     dragState.origY = clickedTable.y;
//                     dragState.table = clickedTable;

//                     if (clickedTable.wrapper) {
//                         clickedTable.wrapper.set({
//                             selectable: true,
//                             evented: true,
//                             stroke: '#3b82f6',
//                             strokeWidth: 2,
//                             strokeDashArray: [5, 5]
//                         });
//                         canvas.setActiveObject(clickedTable.wrapper);
//                     }

//                     // Update toolbars
//                     if (typeof updateObjectToolbar === 'function') {
//                         updateObjectToolbar(clickedTable.wrapper);
//                     }
//                     if (typeof updateFloatingControls === 'function') {
//                         updateFloatingControls(clickedTable.wrapper);
//                     }

//                     safeRender();
//                     return;
//                 }

//                 // SECOND CLICK: Table already selected, now select cell/row/column
//                 const selectionType = determineSelectionType(clickedTable, pointer);

//                 // Handle multi-select with Shift
//                 if (opt.e.shiftKey && selectionType.type === 'cell') {
//                     const exists = state.multiSelectedCells.some(c =>
//                         c.row === selectionType.row && c.col === selectionType.col
//                     );
//                     if (!exists) {
//                         state.multiSelectedCells.push({
//                             row: selectionType.row,
//                             col: selectionType.col
//                         });

//                         if (clickedTable.cells[selectionType.row] &&
//                             clickedTable.cells[selectionType.row][selectionType.col]) {
//                             clickedTable.cells[selectionType.row][selectionType.col].rect.set({
//                                 stroke: '#3b82f6',
//                                 strokeWidth: 2
//                             });
//                         }
//                     }
//                     safeRender();
//                     return;
//                 }

//                 // Clear multi-select if not shift-clicking
//                 state.multiSelectedCells = [];

//                 // Execute selection based on type
//                 switch (selectionType.type) {
//                     case 'cell':
//                         selectCell(clickedTable, selectionType.row, selectionType.col);
//                         dragState.isDragging = false;
//                         break;

//                     case 'row':
//                         selectRow(clickedTable, selectionType.row);
//                         dragState.isDragging = false;
//                         break;

//                     case 'column':
//                         selectColumn(clickedTable, selectionType.col);
//                         dragState.isDragging = false;
//                         break;

//                     case 'table':
//                         // Already selected, prepare for drag
//                         dragState.isDragging = true;
//                         dragState.startPointer = { x: pointer.x, y: pointer.y };
//                         dragState.origX = clickedTable.x;
//                         dragState.origY = clickedTable.y;
//                         dragState.table = clickedTable;
//                         break;
//                 }

//             } catch (error) {
//                 console.error('[Table] Error in mouse:down:', error);
//             }
//         });



//         // Mouse Move Handler

//         canvas.on('mouse:move', function (opt) {
//             try {
//                 const pointer = canvas.getPointer(opt.e);
//                 const dragState = window.tableConfig.dragState;

//                 // 1. Handle resizing (highest priority)
//                 if (resizeState.isResizing && resizeState.table) {
//                     const table = resizeState.table;

//                     if (resizeState.resizingType === 'row') {
//                         const delta = pointer.y - resizeState.startY;
//                         table.resizeRow(resizeState.resizingIndex, delta);
//                         resizeState.startY = pointer.y;
//                     } else if (resizeState.resizingType === 'col') {
//                         // pointer.x is already in canvas coordinates (accounts for zoom)
//                         const delta = pointer.x - resizeState.startX;
//                         table.resizeColumn(resizeState.resizingIndex, delta);
//                         resizeState.startX = pointer.x;
//                     }
//                     return;
//                 }

//                 // 2. If dragging table, update position manually using pointer delta
//                 if (dragState && dragState.isDragging && dragState.table && dragState.startPointer) {
//                     const table = dragState.table;
//                     // calculate delta in canvas coordinates
//                     const dx = pointer.x - dragState.startPointer.x;
//                     const dy = pointer.y - dragState.startPointer.y;

//                     // Move wrapper based on original stored position + delta
//                     if (table.wrapper) {
//                         const newLeft = dragState.origX + dx;
//                         const newTop = dragState.origY + dy;
//                         table.wrapper.set({ left: newLeft, top: newTop });
//                         // Update logical table coordinates for subsequent operations
//                         table.x = newLeft;
//                         table.y = newTop;
//                         table.updateGeometry();
//                         if (validateCanvas()) canvas.requestRenderAll();
//                     }
//                     return;
//                 }

//                 // 3. Show hover preview
//                 const table = findTableAtPoint(pointer.x, pointer.y);

//                 if (table) {
//                     const selectionType = determineSelectionType(table, pointer);
//                     showHoverPreview(table, selectionType);
//                 } else {
//                     clearHoverPreview();
//                     if (validateCanvas()) {
//                         canvas.defaultCursor = 'default';
//                         canvas.hoverCursor = 'default';
//                     }
//                 }
//             } catch (error) {
//                 console.error('[Table] Error in mouse:move:', error);
//             }
//         });


//         // Mouse Up Handler

//         canvas.on('mouse:up', function () {
//             try {
//                 const dragState = window.tableConfig.dragState;

//                 // Stop resizing
//                 resizeState.isResizing = false;
//                 resizeState.resizingType = null;
//                 resizeState.resizingIndex = null;
//                 resizeState.table = null;

//                 // Stop dragging - prefer dragState.table (manual drag) if present
//                 if (dragState && dragState.isDragging) {
//                     const table = dragState.table || state.table;
//                     if (table && table.wrapper) {
//                         // ensure final position is synced
//                         table.x = table.wrapper.left;
//                         table.y = table.wrapper.top;
//                         table.updateGeometry();
//                     }
//                 }

//                 if (dragState) {
//                     dragState.isDragging = false;
//                     dragState.startPointer = null;
//                     // clear manual drag bookkeeping
//                     dragState.origX = null;
//                     dragState.origY = null;
//                     dragState.table = null;
//                 }
//             } catch (error) {
//                 console.error('[Table] Error in mouse:up:', error);
//             }
//         });


//         // Selection Cleared Handler

//         canvas.on('selection:cleared', function () {
//             try {
//                 // Don't reset table selection if we're in the middle of dragging
//                 const dragState = window.tableConfig.dragState;
//                 if (dragState && dragState.isDragging) {
//                     return;
//                 }

//                 // Only reset if there's no active table selection or if we're clearing a non-table selection
//                 if (!state.table || !state.table.wrapper) {
//                     resetTableSelection();
//                 }
//             } catch (error) {
//                 console.error('[Table] Error in selection:cleared:', error);
//             }
//         });


//         // Object Modified Handler

//         canvas.on('object:modified', function (opt) {
//             try {
//                 const target = opt.target;

//                 if (target && target.isTable && target._tableRef) {
//                     const table = target._tableRef;

//                     table.x = target.left;
//                     table.y = target.top;

//                     const newTotalWidth = target.getScaledWidth();
//                     const newTotalHeight = target.getScaledHeight();

//                     const newColWidth = newTotalWidth / table.cols;
//                     const newRowHeight = newTotalHeight / table.rows;

//                     table.colWidths.fill(newColWidth);
//                     table.rowHeights.fill(newRowHeight);

//                     table.updateHandlePositions();
//                     table.updateGeometry();

//                     target.set({ scaleX: 1, scaleY: 1 });
//                 }
//             } catch (error) {
//                 console.error('[Table] Error in object:modified:', error);
//             }
//         });


//         // Double Click Handler

//         canvas.on('mouse:dblclick', function (opt) {
//             try {
//                 const target = opt.target;

//                 if (target && target._tableRef && target._isCell) {
//                     const table = target._tableRef;

//                     for (let r = 0; r < table.rows; r++) {
//                         if (!table.cells[r]) continue;

//                         for (let c = 0; c < table.cols; c++) {
//                             const cell = table.cells[r][c];

//                             if (cell && (cell.text === target || cell.rect === target)) {
//                                 if (cell.text) {
//                                     cell.text.set({ editable: true, selectable: true });
//                                     cell.text.enterEditing();
//                                     cell.isEditing = true;

//                                     if (typeof updateObjectToolbar === 'function') {
//                                         updateObjectToolbar(cell.text);
//                                     }

//                                     safeRender();
//                                 }
//                                 return;
//                             }
//                         }
//                     }
//                 }
//             } catch (error) {
//                 console.error('[Table] Error in mouse:dblclick:', error);
//             }
//         });


//         // Text Changed Handler

//         canvas.on('text:changed', function (opt) {
//             try {
//                 const text = opt.target;

//                 if (text && text._tableRef) {
//                     const table = text._tableRef;

//                     if (!table.cells) return;

//                     const cell = table.cells.flat().find(c => c && c.text === text);

//                     if (cell) {
//                         const textHeight = text.calcTextHeight();
//                         const currentHeight = cell.rect.height;

//                         if (textHeight > currentHeight - 15) {
//                             const newHeight = Math.max(CONFIG.MIN_ROW_HEIGHT, textHeight + 15);
//                             table.rowHeights[cell.row] = newHeight;
//                             table.updateGeometry();
//                         }
//                     }
//                 }
//             } catch (error) {
//                 console.error('[Table] Error in text:changed:', error);
//             }
//         });


//         // Text Editing Entered Handler

//         canvas.on('text:editing:entered', function (opt) {
//             try {
//                 const target = opt.target;
//                 if (target && target._tableRef) {
//                     // 🧩 Prevent the browser from auto-scrolling the hidden textarea
//                     if (target.hiddenTextarea) {
//                         target.hiddenTextarea.scrollIntoView = () => { };
//                     }

//                     if (typeof updateObjectToolbar === 'function') {
//                         updateObjectToolbar(target);
//                     }
//                 }
//             } catch (error) {
//                 console.error('[Table] Error in text:editing:entered:', error);
//             }
//         });

//         // Text Editing Exited Handler

//         canvas.on('text:editing:exited', function (opt) {
//             try {
//                 if (opt.target && opt.target._tableRef) {
//                     opt.target.set({ editable: false, selectable: false });

//                     const table = opt.target._tableRef;
//                     if (table.cells) {
//                         table.cells.flat().forEach(c => {
//                             if (c && c.text === opt.target) {
//                                 c.isEditing = false;
//                             }
//                         });
//                     }

//                     safeRender();
//                 }
//             } catch (error) {
//                 console.error('[Table] Error in text:editing:exited:', error);
//             }
//         });


//         // Selection Created Handler (prevents conflicts)

//         canvas.on('selection:created', function (opt) {
//             try {
//                 // Check if selection contains table elements
//                 const target = opt.selected?.[0] || opt.target;

//                 // If selecting non-table objects, reset table selection
//                 if (target && !target.isTable && !target._isCell) {
//                     resetTableSelection();
//                 }
//             } catch (error) {
//                 console.error('[Table] Error in selection:created:', error);
//             }
//         });

//         window.tableConfig.isInitialized = true;


//     } catch (error) {
//         console.error('[Table] Error initializing events:', error);
//     }
// };

window.initializeTableEvents = function () {
    if (!validateCanvas()) {
        console.error('[Table] Cannot initialize - canvas not available');
        return;
    }
    if (window.tableConfig.isInitialized) {
        console.warn('[Table] Events already initialized, cleaning up first');
        window.cleanupTableEvents();
    }
    try {
        const state = window.tableConfig.tableSelectionState;
        const resizeState = window.tableConfig.resizeState;
        window.tableConfig.dragState = window.tableConfig.dragState || { isDragging: false, startPointer: null, table: null, dragThreshold: 5, hasMoved: false };
        const dragState = window.tableConfig.dragState;
        canvas.on('mouse:down', function (opt) {
            try {
                const pointer = canvas.getPointer(opt.e);
                const target = opt.target;
                if (target && target._isResizeHandle) {
                    resizeState.isResizing = true;
                    resizeState.table = target._tableRef;
                    if (target._rowIndex !== undefined) {
                        resizeState.resizingType = 'row';
                        resizeState.resizingIndex = target._rowIndex - 1;
                    } else {
                        resizeState.resizingType = 'col';
                        resizeState.resizingIndex = target._colIndex - 1;
                    }
                    resizeState.startY = pointer.y;
                    resizeState.startX = pointer.x;
                    opt.e.preventDefault();
                    opt.e.stopPropagation();
                    return;
                }
                const clickedTable = findTableAtPoint(pointer.x, pointer.y);
                if (!clickedTable) {
                    resetTableSelection();
                    dragState.isDragging = false;
                    return;
                }
                const isTableAlreadySelected = (state.table === clickedTable);
                if (!isTableAlreadySelected) {
                    selectTable(clickedTable);
                    dragState.isDragging = true;
                    dragState.startPointer = { x: pointer.x, y: pointer.y };
                    dragState.origX = clickedTable.x;
                    dragState.origY = clickedTable.y;
                    dragState.table = clickedTable;
                    dragState.dragThreshold = 5;
                    dragState.hasMoved = false;
                    if (clickedTable.wrapper) {
                        clickedTable.wrapper.set({ selectable: true, evented: true, stroke: '#3b82f6', strokeWidth: 2, strokeDashArray: [5, 5] });
                        canvas.setActiveObject(clickedTable.wrapper);
                    }
                    if (typeof updateObjectToolbar === 'function') {
                        updateObjectToolbar(clickedTable.wrapper);
                    }
                    if (typeof updateFloatingControls === 'function') {
                        updateFloatingControls(clickedTable.wrapper);
                    }
                    safeRender();
                    return;
                }
                const selectionType = determineSelectionType(clickedTable, pointer);
                if (opt.e.shiftKey && selectionType.type === 'cell') {
                    const exists = state.multiSelectedCells.some(c => c.row === selectionType.row && c.col === selectionType.col);
                    if (!exists) {
                        state.multiSelectedCells.push({ row: selectionType.row, col: selectionType.col });
                        if (clickedTable.cells[selectionType.row]?.[selectionType.col]) {
                            clickedTable.cells[selectionType.row][selectionType.col].rect.set({ stroke: '#3b82f6', strokeWidth: 2 });
                        }
                    }
                    safeRender();
                    return;
                }
                state.multiSelectedCells = [];
                switch (selectionType.type) {
                    case 'cell':
                        selectCell(clickedTable, selectionType.row, selectionType.col);
                        dragState.isDragging = false;
                        break;
                    case 'row':
                        selectRow(clickedTable, selectionType.row);
                        dragState.isDragging = false;
                        break;
                    case 'column':
                        selectColumn(clickedTable, selectionType.col);
                        dragState.isDragging = false;
                        break;
                    case 'table':
                        dragState.isDragging = true;
                        dragState.startPointer = { x: pointer.x, y: pointer.y };
                        dragState.origX = clickedTable.x;
                        dragState.origY = clickedTable.y;
                        dragState.table = clickedTable;
                        dragState.dragThreshold = 5;
                        dragState.hasMoved = false;
                        break;
                }
            } catch (error) {
                console.error('[Table] Error in mouse:down:', error);
            }
        });
        canvas.on('mouse:move', function (opt) {
            try {
                const pointer = canvas.getPointer(opt.e);
                if (resizeState.isResizing && resizeState.table) {
                    const table = resizeState.table;
                    if (resizeState.resizingType === 'row') {
                        const delta = pointer.y - resizeState.startY;
                        table.resizeRow(resizeState.resizingIndex, delta);
                        resizeState.startY = pointer.y;
                    } else if (resizeState.resizingType === 'col') {
                        const delta = pointer.x - resizeState.startX;
                        table.resizeColumn(resizeState.resizingIndex, delta);
                        resizeState.startX = pointer.x;
                    }
                    return;
                }
                if (dragState.isDragging && dragState.table && dragState.startPointer) {
                    if (!dragState.hasMoved) {
                        const dx = Math.abs(pointer.x - dragState.startPointer.x);
                        const dy = Math.abs(pointer.y - dragState.startPointer.y);
                        if (dx > dragState.dragThreshold || dy > dragState.dragThreshold) {
                            dragState.hasMoved = true;
                            if (validateCanvas()) canvas.defaultCursor = 'move';
                        }
                    }
                    if (dragState.hasMoved) {
                        const table = dragState.table;
                        const dx = pointer.x - dragState.startPointer.x;
                        const dy = pointer.y - dragState.startPointer.y;
                        if (table.wrapper) {
                            const newLeft = dragState.origX + dx;
                            const newTop = dragState.origY + dy;
                            table.wrapper.set({ left: newLeft, top: newTop });
                            table.x = newLeft;
                            table.y = newTop;
                            table.updateGeometry();
                            if (validateCanvas()) canvas.requestRenderAll();
                        }
                    }
                    return;
                }
                const table = findTableAtPoint(pointer.x, pointer.y);
                if (table) {
                    const selectionType = determineSelectionType(table, pointer);
                    showHoverPreview(table, selectionType);
                } else {
                    clearHoverPreview();
                    if (validateCanvas()) {
                        canvas.defaultCursor = 'default';
                        canvas.hoverCursor = 'default';
                    }
                }
            } catch (error) {
                console.error('[Table] Error in mouse:move:', error);
            }
        });
        canvas.on('mouse:up', function () {
            try {
                resizeState.isResizing = false;
                resizeState.resizingType = null;
                resizeState.resizingIndex = null;
                resizeState.table = null;
                if (dragState.isDragging) {
                    const table = dragState.table || state.table;
                    if (table && table.wrapper) {
                        table.x = table.wrapper.left;
                        table.y = table.wrapper.top;
                        table.updateGeometry();
                    }
                    dragState.isDragging = false;
                    dragState.startPointer = null;
                    dragState.origX = null;
                    dragState.origY = null;
                    dragState.table = null;
                    dragState.hasMoved = false;
                    if (validateCanvas()) canvas.defaultCursor = 'default';
                }
            } catch (error) {
                console.error('[Table] Error in mouse:up:', error);
            }
        });
        canvas.on('selection:cleared', function () {
            try {
                const dragState = window.tableConfig.dragState;
                if (dragState && dragState.isDragging) return;
                if (!state.table || !state.table.wrapper) resetTableSelection();
            } catch (error) {
                console.error('[Table] Error in selection:cleared:', error);
            }
        });
        canvas.on('object:modified', function (opt) {
            try {
                const target = opt.target;
                if (target && target.isTable && target._tableRef) {
                    const table = target._tableRef;
                    table.x = target.left;
                    table.y = target.top;
                    const newTotalWidth = target.getScaledWidth();
                    const newTotalHeight = target.getScaledHeight();
                    const newColWidth = newTotalWidth / table.cols;
                    const newRowHeight = newTotalHeight / table.rows;
                    table.colWidths.fill(newColWidth);
                    table.rowHeights.fill(newRowHeight);
                    table.updateHandlePositions();
                    table.updateGeometry();
                    target.set({ scaleX: 1, scaleY: 1 });
                }
            } catch (error) {
                console.error('[Table] Error in object:modified:', error);
            }
        });
        canvas.on('mouse:dblclick', function (opt) {
            try {
                const target = opt.target;
                if (target && target._tableRef && target._isCell) {
                    const table = target._tableRef;
                    for (let r = 0; r < table.rows; r++) {
                        if (!table.cells[r]) continue;
                        for (let c = 0; c < table.cols; c++) {
                            const cell = table.cells[r][c];
                            if (cell && (cell.text === target || cell.rect === target)) {
                                if (cell.text) {
                                    cell.text.set({ editable: true, selectable: true });
                                    cell.text.enterEditing();
                                    cell.isEditing = true;
                                    if (typeof updateObjectToolbar === 'function') {
                                        updateObjectToolbar(cell.text);
                                    }
                                    safeRender();
                                }
                                return;
                            }
                        }
                    }
                }
            } catch (error) {
                console.error('[Table] Error in mouse:dblclick:', error);
            }
        });
        canvas.on('text:changed', function (opt) {
            try {
                const text = opt.target;
                if (text && text._tableRef) {
                    const table = text._tableRef;
                    if (!table.cells) return;
                    const cell = table.cells.flat().find(c => c && c.text === text);
                    if (cell) {
                        const textHeight = text.calcTextHeight();
                        const currentHeight = cell.rect.height;
                        if (textHeight > currentHeight - 15) {
                            const newHeight = Math.max(CONFIG.MIN_ROW_HEIGHT, textHeight + 15);
                            table.rowHeights[cell.row] = newHeight;
                            table.updateGeometry();
                        }
                    }
                }
            } catch (error) {
                console.error('[Table] Error in text:changed:', error);
            }
        });
        canvas.on('text:editing:entered', function (opt) {
            try {
                const target = opt.target;
                if (target && target._tableRef) {
                    if (target.hiddenTextarea) {
                        target.hiddenTextarea.scrollIntoView = () => { };
                    }
                    if (typeof updateObjectToolbar === 'function') {
                        updateObjectToolbar(target);
                    }
                }
            } catch (error) {
                console.error('[Table] Error in text:editing:entered:', error);
            }
        });
        canvas.on('text:editing:exited', function (opt) {
            try {
                if (opt.target && opt.target._tableRef) {
                    opt.target.set({ editable: false, selectable: false });
                    const table = opt.target._tableRef;
                    if (table.cells) {
                        table.cells.flat().forEach(c => {
                            if (c && c.text === opt.target) {
                                c.isEditing = false;
                            }
                        });
                    }
                    safeRender();
                }
            } catch (error) {
                console.error('[Table] Error in text:editing:exited:', error);
            }
        });
        canvas.on('selection:created', function (opt) {
            try {
                const target = opt.selected?.[0] || opt.target;
                if (target && !target.isTable && !target._isCell) {
                    resetTableSelection();
                }
            } catch (error) {
                console.error('[Table] Error in selection:created:', error);
            }
        });
        window.tableConfig.isInitialized = true;
    } catch (error) {
        console.error('[Table] Error initializing events:', error);
    }
};
// 9. SAFE AUTO-INITIALIZATION
function initializeWhenReady() {
    // Check if the global canvas from main.js is ready
    if (typeof canvas !== 'undefined' && canvas !== null) {
        console.log('[Table] Global canvas detected. Initializing...');

        // Clean up any old listeners if they exist
        if (typeof window.cleanupTableEvents === 'function') {
            try { window.cleanupTableEvents(); } catch (e) { }
        }

        // Initialize table events
        if (typeof window.initializeTableEvents === 'function') {
            window.initializeTableEvents();
        }
    } else {
        // If main.js hasn't finished setting up the canvas, wait and try again
        setTimeout(initializeWhenReady, 50);
    }
}

// Start the check
initializeWhenReady();



