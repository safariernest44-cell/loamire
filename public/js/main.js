// Mobile menu
const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('.main-nav');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
}

// Lookbook filter (Atelier page)
const chips = document.querySelectorAll('.chip[data-filter]');
const looks = document.querySelectorAll('.look-card[data-category]');
const emptyMsg = document.querySelector('.empty-filter');
chips.forEach((chip) =>
  chip.addEventListener('click', () => {
    chips.forEach((c) => c.classList.toggle('active', c === chip));
    const f = chip.dataset.filter;
    let shown = 0;
    looks.forEach((l) => {
      const show = f === 'all' || l.dataset.category === f;
      l.hidden = !show;
      if (show) shown++;
    });
    if (emptyMsg) emptyMsg.hidden = shown > 0 || looks.length === 0;
  })
);

// Open the lookbook on one collection, e.g. /atelier?collection=Fuchsia%20Bloom
const wanted = new URLSearchParams(location.search).get('collection');
if (wanted) {
  const chip = [...chips].find((c) => c.dataset.filter === wanted);
  if (chip) chip.click();
}

// Custom colour designer (Textiles page)
const designer = document.querySelector('.colour-designer');
if (designer) {
  const preview = designer.querySelector('.dye-preview');
  const slots = [...designer.querySelectorAll('.slot')];
  const inputs = slots.map((s) => s.querySelector('input[type=color]'));
  const accentBox = designer.querySelector('input[name=use_accent]');
  const names = {};
  designer.querySelectorAll('.palette button').forEach((b) => { names[b.dataset.hex] = b.dataset.name; });
  let active = 0;

  const update = () => {
    const useAccent = accentBox.checked;
    if (!useAccent && active === 2) active = 0;
    slots.forEach((s, i) => {
      s.classList.toggle('active', i === active);
      s.classList.toggle('off', i === 2 && !useAccent);
      const hex = inputs[i].value.toLowerCase();
      s.querySelector('.slot-name').textContent = names[hex] || (window.colourName ? window.colourName(hex) : 'Custom shade');
    });
    preview.style.setProperty('--c1', inputs[0].value);
    preview.style.setProperty('--c2', inputs[1].value);
    preview.style.setProperty('--c3', useAccent ? inputs[2].value : inputs[1].value);
    designer.querySelectorAll('.palette button').forEach((b) =>
      b.classList.toggle('chosen', inputs.some((inp, i) => (i < 2 || useAccent) && inp.value.toLowerCase() === b.dataset.hex))
    );
  };

  slots.forEach((s, i) => s.addEventListener('click', () => { if (i === 2 && !accentBox.checked) accentBox.checked = true; active = i; update(); }));
  inputs.forEach((inp, i) => inp.addEventListener('input', () => { active = i; update(); }));
  accentBox.addEventListener('change', update);
  designer.querySelectorAll('.palette button').forEach((b) =>
    b.addEventListener('click', () => {
      inputs[active].value = b.dataset.hex;
      const last = accentBox.checked ? 2 : 1;
      active = active >= last ? 0 : active + 1; // move on to the next box
      update();
    })
  );
  update();
}

// "Start your piece" form (Atelier)
const requestForm = document.querySelector('.request-form');
if (requestForm) {
  const lookField = requestForm.querySelector('.look-field');
  const measureFields = requestForm.querySelector('.measure-fields');
  const sync = () => {
    lookField.hidden = requestForm.querySelector('input[name=service]:checked')?.value !== 'Made-to-measure';
    measureFields.hidden = requestForm.querySelector('input[name=measure]:checked')?.value !== 'now';
  };
  requestForm.addEventListener('change', sync);
  sync();

  // Photo previews + limit
  const photoInput = requestForm.querySelector('.photo-input');
  const previews = requestForm.querySelector('.photo-previews');
  const max = 4;
  photoInput.addEventListener('change', () => {
    previews.innerHTML = '';
    const files = [...photoInput.files];
    if (files.length > max) {
      alert(`Please choose up to ${max} photos.`);
      photoInput.value = '';
      return;
    }
    files.forEach((f) => {
      const img = document.createElement('img');
      img.src = URL.createObjectURL(f);
      img.alt = f.name;
      previews.appendChild(img);
    });
  });
}

// "Are you sure?" before deleting (admin)
document.querySelectorAll('form[data-confirm]').forEach((form) =>
  form.addEventListener('submit', (e) => {
    if (!confirm(form.dataset.confirm)) e.preventDefault();
  })
);
