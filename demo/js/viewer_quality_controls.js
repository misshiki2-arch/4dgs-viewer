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
  ui.noBudget = document.getElementById('noBudget');
  for (const [name, title] of [['interaction','操作中'], ['playback','再生中']]) {
    const panel = document.createElement('fieldset');
    const legend = document.createElement('legend');
    const id = 'use' + name[0].toUpperCase() + name.slice(1) + 'Override';
    const toggle = ui[id+'Check'] = createCheckbox(id, true);
    toggle.setAttribute('aria-label', title+'の上書き');
    legend.append(toggle, title+'の上書き');
    panel.append(legend);
    for (const [suffix, text, value] of [['Stride','候補間隔',8], ['MaxVisible','可視点の予算',30000], ['RenderScale','内部倍率',0.5]]) {
      const key = name+suffix, scale = suffix==='RenderScale';
      const row = document.createElement('div');
      row.className = 'row';
      const label = document.createElement('label');
      label.htmlFor = key;
      label.textContent = text;
      const number = ui[key+'Input'] = createNumberInput(key,value,scale?0.05:1,scale?1:4294967295,scale?'any':1,'8em');
      const inherit = ui[key+'InputInherit'] = createCheckbox(key+'Inherit');
      const caption = document.createElement('label');
      caption.append(inherit,'基本を継承');
      row.append(label,number,caption);
      panel.append(row);
    }
    document.getElementById('overrides').append(panel);
  }
}

export { ensureRow, setRowContents, createLabel, createCheckbox, createNumberInput, createNote, appendWithSpaces };
