function ensureRow(ui, rowId) {
  let row = document.getElementById(rowId);
  if (row) return row;

  row = document.createElement('div');
  row.className = 'row';
  row.id = rowId;
  row.style.display = 'flex';
  row.style.alignItems = 'center';
  row.style.flexWrap = 'wrap';
  row.style.gap = '8px';
  row.style.margin = '4px 0';
  row.style.lineHeight = '1.4';
  ui.info.parentElement.insertBefore(row, ui.info);
  return row;
}

function setRowContents(row, nodes) {
  row.replaceChildren(...nodes);
}

function createLabel(text, minWidth = null) {
  const span = document.createElement('span');
  span.textContent = text;
  if (minWidth) span.style.minWidth = minWidth;
  return span;
}

function createCheckbox(id, checked = false) {
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = id;
  input.checked = checked;
  return input;
}

function createNumberInput(id, value, min = null, max = null, step = null, width = '92px') {
  const input = document.createElement('input');
  input.type = 'number';
  input.id = id;
  input.value = String(value);
  if (min !== null) input.min = String(min);
  if (max !== null) input.max = String(max);
  if (step !== null) input.step = String(step);
  input.style.width = width;
  input.style.boxSizing = 'border-box';
  return input;
}

function createNote(id, text = '') {
  const span = document.createElement('span');
  span.id = id;
  span.style.fontSize = '0.9em';
  span.style.opacity = '0.82';
  span.style.marginLeft = '4px';
  span.textContent = text;
  return span;
}

function appendWithSpaces(...nodes) {
  const out = [];
  nodes.forEach((node, i) => {
    if (i > 0) out.push(document.createTextNode(' '));
    out.push(node);
  });
  return out;
}

export function ensureQualityOverrideControls(ui) {
  const row1 = ensureRow(ui, 'qualityOverrideRow1');
  setRowContents(row1, appendWithSpaces(
    createCheckbox('usePlaybackOverride', false),
    createLabel('use playback override')
  ));

  const row2 = ensureRow(ui, 'qualityOverrideRow2');
  setRowContents(row2, appendWithSpaces(
    createLabel('playback stride', '140px'),
    createNumberInput('playbackStride', 1, 1, 9999, 1),
    createNote('playbackStrideNote', 'coarser draw sampling while playing')
  ));

  const row3 = ensureRow(ui, 'qualityOverrideRow3');
  setRowContents(row3, appendWithSpaces(
    createLabel('playback max visible', '140px'),
    createNumberInput('playbackMaxVisible', 0, 0, null, 1),
    createNote('playbackMaxVisibleNote', 'limit visible splats while playing')
  ));

  const row4 = ensureRow(ui, 'qualityOverrideRow4');
  setRowContents(row4, appendWithSpaces(
    createLabel('playback render scale', '140px'),
    createNumberInput('playbackRenderScale', 1.0, 0.05, 1.0, 0.05),
    createNote('playbackRenderScaleNote', 'lower internal resolution while playing')
  ));

  const row5 = ensureRow(ui, 'qualityOverrideRow5');
  setRowContents(row5, appendWithSpaces(
    createCheckbox('useInteractionOverride', false),
    createLabel('use interaction override')
  ));

  const row6 = ensureRow(ui, 'qualityOverrideRow6');
  setRowContents(row6, appendWithSpaces(
    createLabel('interaction stride', '140px'),
    createNumberInput('interactionStride', 1, 1, 9999, 1),
    createNote('interactionStrideNote', 'coarser draw sampling while dragging')
  ));

  const row7 = ensureRow(ui, 'qualityOverrideRow7');
  setRowContents(row7, appendWithSpaces(
    createLabel('interaction max visible', '140px'),
    createNumberInput('interactionMaxVisible', 0, 0, null, 1),
    createNote('interactionMaxVisibleNote', 'limit visible splats while dragging')
  ));

  const row8 = ensureRow(ui, 'qualityOverrideRow8');
  setRowContents(row8, appendWithSpaces(
    createLabel('interaction render scale', '140px'),
    createNumberInput('interactionRenderScale', 1.0, 0.05, 1.0, 0.05),
    createNote('interactionRenderScaleNote', 'lower internal resolution while dragging')
  ));

  ui.usePlaybackOverrideCheck = document.getElementById('usePlaybackOverride');
  ui.playbackStrideInput = document.getElementById('playbackStride');
  ui.playbackStrideNote = document.getElementById('playbackStrideNote');
  ui.playbackMaxVisibleInput = document.getElementById('playbackMaxVisible');
  ui.playbackMaxVisibleNote = document.getElementById('playbackMaxVisibleNote');
  ui.playbackRenderScaleInput = document.getElementById('playbackRenderScale');
  ui.playbackRenderScaleNote = document.getElementById('playbackRenderScaleNote');
  ui.useInteractionOverrideCheck = document.getElementById('useInteractionOverride');
  ui.interactionStrideInput = document.getElementById('interactionStride');
  ui.interactionStrideNote = document.getElementById('interactionStrideNote');
  ui.interactionMaxVisibleInput = document.getElementById('interactionMaxVisible');
  ui.interactionMaxVisibleNote = document.getElementById('interactionMaxVisibleNote');
  ui.interactionRenderScaleInput = document.getElementById('interactionRenderScale');
  ui.interactionRenderScaleNote = document.getElementById('interactionRenderScaleNote');
}


export { ensureRow, setRowContents, createLabel, createCheckbox, createNumberInput, createNote, appendWithSpaces };
