(() => {
  const MM_PER_INCH = 25.4;

  const DEFAULTS_MM = {
    placketLength: 620,
    buttonCount: 5,
    topOffset: 28,
    bottomOffset: 140,
    buttonDiameter: 24,
    buttonThickness: 4,
    placketWidth: 54,
    seamAllowance: 15
  };

  const LENGTH_KEYS = [
    'placketLength',
    'topOffset',
    'bottomOffset',
    'buttonDiameter',
    'buttonThickness',
    'placketWidth',
    'seamAllowance'
  ];

  let currentUnit = 'mm';

  const form = document.getElementById('gauge-form');
  const resetBtn = document.getElementById('reset-btn');
  const unitButtons = document.querySelectorAll('.unit-btn');
  const unitLabels = document.querySelectorAll('.unit-label');
  const validationNote = document.getElementById('validation-note');
  const scaleBadge = document.getElementById('scale-badge');

  const outSlit = document.getElementById('out-slit');
  const outSpacing = document.getElementById('out-spacing');
  const outSpan = document.getElementById('out-span');
  const outAllowance = document.getElementById('out-allowance');
  const positionsList = document.getElementById('positions-list');

  const inputs = {
    placketLength: document.getElementById('placket-length'),
    buttonCount: document.getElementById('button-count'),
    topOffset: document.getElementById('top-offset'),
    bottomOffset: document.getElementById('bottom-offset'),
    buttonDiameter: document.getElementById('button-diameter'),
    buttonThickness: document.getElementById('button-thickness'),
    placketWidth: document.getElementById('placket-width'),
    seamAllowance: document.getElementById('seam-allowance')
  };

  function toMm(val, unit) {
    return unit === 'in' ? val * MM_PER_INCH : val;
  }

  function fromMm(mm, unit) {
    return unit === 'in' ? mm / MM_PER_INCH : mm;
  }

  function formatMeasure(mm, unit = currentUnit) {
    const val = fromMm(mm, unit);
    const decimals = unit === 'in' ? 2 : 1;
    return `${val.toFixed(decimals)} ${unit}`;
  }

  function readValuesInMm() {
    const data = {};
    for (const [key, input] of Object.entries(inputs)) {
      if (!input) continue;
      const raw = parseFloat(input.value);
      if (key === 'buttonCount') {
        data[key] = Number.isFinite(raw) ? Math.round(raw) : DEFAULTS_MM.buttonCount;
      } else {
        const safe = Number.isFinite(raw) ? raw : fromMm(DEFAULTS_MM[key], currentUnit);
        data[key] = toMm(safe, currentUnit);
      }
    }
    return data;
  }

  function validate(v) {
    const warnings = [];
    if (v.buttonCount < 2 || v.buttonCount > 16) {
      warnings.push('Button count should be between 2 and 16.');
    }
    if (v.placketLength <= 0 || v.placketWidth <= 0) {
      warnings.push('Placket dimensions must be greater than zero.');
    }
    const usableSpan = v.placketLength - v.topOffset - v.bottomOffset;
    if (usableSpan <= 0) {
      warnings.push('Top and bottom offsets exceed the placket length.');
    }
    const slit = v.buttonDiameter + v.buttonThickness + 2;
    const spacing = v.buttonCount > 1 ? usableSpan / (v.buttonCount - 1) : 0;
    if (usableSpan > 0 && spacing <= slit) {
      warnings.push('Center spacing is tighter than the buttonhole slit length.');
    }
    if (v.seamAllowance * 2 >= v.placketWidth) {
      warnings.push('Seam allowance is too wide for the placket width.');
    } else if (slit >= v.placketWidth - v.seamAllowance) {
      warnings.push('Buttonhole slit approaches the seam allowance edge.');
    }
    return warnings;
  }

  function getSvgElement() {
    return document.getElementById('placket-svg') || document.querySelector('.cloth-stage svg');
  }

  function renderSvg(v, calc) {
    const svg = getSvgElement();
    if (!svg) return;

    const svgNS = 'http://www.w3.org/2000/svg';
    const viewW = 360;
    const viewH = 520;
    svg.setAttribute('viewBox', `0 0 ${viewW} ${viewH}`);

    while (svg.firstChild) {
      svg.removeChild(svg.firstChild);
    }

    const padX = 64;
    const padY = 28;
    const maxDrawW = viewW - padX * 2;
    const maxDrawH = viewH - padY * 2;

    const safeLen = Math.max(v.placketLength, 10);
    const safeWid = Math.max(v.placketWidth, 10);
    const scale = Math.min(maxDrawH / safeLen, (maxDrawW * 0.72) / safeWid);

    const drawH = safeLen * scale;
    const drawW = Math.max(safeWid * scale, 28);
    const x0 = (viewW - drawW) / 2;
    const y0 = (viewH - drawH) / 2;

    if (scaleBadge) {
      const ratio = 1 / scale;
      scaleBadge.textContent = `Scale 1 : ${ratio.toFixed(1)}`;
    }

    const addEl = (tag, attrs, parent = svg) => {
      const el = document.createElementNS(svgNS, tag);
      for (const [k, val] of Object.entries(attrs)) {
        el.setAttribute(k, String(val));
      }
      parent.appendChild(el);
      return el;
    };

    // Cloth placket body
    addEl('rect', {
      x: x0,
      y: y0,
      width: drawW,
      height: drawH,
      rx: 3,
      fill: '#fbf8f3',
      stroke: '#2c353d',
      'stroke-width': 1.5
    });

    // Seam allowance dashed line
    const seamPx = Math.min(v.seamAllowance * scale, drawW * 0.45);
    if (seamPx > 1) {
      addEl('line', {
        x1: x0 + seamPx,
        y1: y0 + 2,
        x2: x0 + seamPx,
        y2: y0 + drawH - 2,
        stroke: '#5e6a75',
        'stroke-width': 1,
        'stroke-dasharray': '4 3'
      });
    }

    // Centerline
    const centerX = x0 + drawW / 2;
    addEl('line', {
      x1: centerX,
      y1: y0 + 4,
      x2: centerX,
      y2: y0 + drawH - 4,
      stroke: '#d4cbbd',
      'stroke-width': 1,
      'stroke-dasharray': '2 4'
    });

    // Buttons and buttonhole slits
    const slitPx = Math.min(calc.slitLength * scale, drawW * 0.8);
    const radiusPx = Math.max((v.buttonDiameter * scale) / 2, 3);

    calc.positions.forEach((posMm, idx) => {
      const cy = y0 + posMm * scale;
      if (cy < y0 || cy > y0 + drawH) return;

      // Subtle button outline
      addEl('circle', {
        cx: centerX,
        cy,
        r: radiusPx,
        fill: 'rgba(74, 93, 110, 0.08)',
        stroke: '#4a5d6e',
        'stroke-width': 1
      });

      // Horizontal buttonhole slit
      const sx1 = centerX - slitPx / 2;
      const sx2 = centerX + slitPx / 2;
      addEl('line', {
        x1: sx1,
        y1: cy,
        x2: sx2,
        y2: cy,
        stroke: '#8c6d46',
        'stroke-width': 2.2,
        'stroke-linecap': 'round'
      });

      // Bar-tack ends
      addEl('line', {
        x1: sx1,
        y1: cy - 3,
        x2: sx1,
        y2: cy + 3,
        stroke: '#8c6d46',
        'stroke-width': 1.4
      });
      addEl('line', {
        x1: sx2,
        y1: cy - 3,
        x2: sx2,
        y2: cy + 3,
        stroke: '#8c6d46',
        'stroke-width': 1.4
      });

      // Index label on the right
      const label = addEl('text', {
        x: x0 + drawW + 12,
        y: cy + 3.5,
        fill: '#5e6a75',
        'font-size': '10.5',
        'font-family': 'inherit'
      });
      label.textContent = `#${idx + 1} · ${formatMeasure(posMm)}`;
    });
  }

  function update() {
    const v = readValuesInMm();
    const warnings = validate(v);

    if (validationNote) {
      validationNote.textContent = warnings[0] || '';
    }

    const slitLength = Math.max(0, v.buttonDiameter + v.buttonThickness + 2);
    const usableSpan = Math.max(0, v.placketLength - v.topOffset - v.bottomOffset);
    const spacing = v.buttonCount > 1 ? usableSpan / (v.buttonCount - 1) : 0;

    const positions = [];
    const count = Math.max(2, Math.min(16, v.buttonCount));
    for (let i = 0; i < count; i += 1) {
      positions.push(v.topOffset + i * spacing);
    }

    if (outSlit) outSlit.textContent = formatMeasure(slitLength);
    if (outSpacing) outSpacing.textContent = formatMeasure(spacing);
    if (outSpan) outSpan.textContent = formatMeasure(usableSpan);
    if (outAllowance) outAllowance.textContent = formatMeasure(v.seamAllowance);

    if (positionsList) {
      positionsList.innerHTML = '';
      positions.forEach((pos, idx) => {
        const li = document.createElement('li');
        li.textContent = `Button ${idx + 1}: ${formatMeasure(pos)} from top`;
        positionsList.appendChild(li);
      });
    }

    renderSvg(v, { slitLength, usableSpan, spacing, positions });
  }

  function switchUnit(nextUnit) {
    if (nextUnit === currentUnit) return;
    const prevUnit = currentUnit;
    currentUnit = nextUnit;

    unitButtons.forEach((btn) => {
      const active = btn.dataset.unit === nextUnit;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    unitLabels.forEach((el) => { 
      el.textContent = nextUnit;
    });

    LENGTH_KEYS.forEach((key) => {
      const input = inputs[key];
      if (!input) return;
      const raw = parseFloat(input.value);
      if (Number.isFinite(raw)) {
        const mm = toMm(raw, prevUnit);
        const converted = fromMm(mm, nextUnit);
        input.value = nextUnit === 'in' ? converted.toFixed(2) : converted.toFixed(1).replace(/\.0$/, '');
      }
      input.step = nextUnit === 'in' ? '0.05' : '0.5';
    });

    update();
  }

  function resetDefaults() {
    LENGTH_KEYS.forEach((key) => {
      const input = inputs[key];
      if (!input) return;
      const val = fromMm(DEFAULTS_MM[key], currentUnit);
      input.value = currentUnit === 'in' ? val.toFixed(2) : String(DEFAULTS_MM[key]);
    });
    if (inputs.buttonCount) {
      inputs.buttonCount.value = String(DEFAULTS_MM.buttonCount);
    }
    update();
  }

  if (form) {
    form.addEventListener('input', update);
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', resetDefaults);
  }

  unitButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.unit;
      if (next === 'mm' || next === 'in') {
        switchUnit(next);
      }
    });
  });

  update();
})();
