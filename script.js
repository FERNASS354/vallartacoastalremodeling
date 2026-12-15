const themeChoices = [...document.querySelectorAll('[data-theme-choice]')];

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  for (const button of themeChoices) {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
  }
}

let savedTheme;
try {
  savedTheme = localStorage.getItem('vcr-theme');
} catch {
  // Browsers can disable storage. Switching themes still works on the current page.
}
if (themeChoices.some(button => button.dataset.themeChoice === savedTheme)) applyTheme(savedTheme);

for (const button of themeChoices) {
  button.addEventListener('click', () => {
    const theme = button.dataset.themeChoice;
    applyTheme(theme);
    try {
      localStorage.setItem('vcr-theme', theme);
    } catch {
      // The current selection remains active for this page.
    }
  });
}

const menus = [...document.querySelectorAll('header details')];
for (const menu of menus) {
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  menu.addEventListener('toggle', () => {
    if (menu.open) for (const other of menus) if (other !== menu) other.open = false;
  });
}
for (const type of ['click', 'focusin']) {
  document.addEventListener(type, event => {
    for (const menu of menus) {
      if (!menu.contains(event.target) || (type === 'click' && event.target.closest('a'))) menu.open = false;
    }
  });
}

const scenes = [...document.querySelectorAll('[data-scene]')];
if (scenes.length) {
  let current = 0;
  document.querySelector('.scene-tools').hidden = false;
  for (const control of document.querySelectorAll('[data-scene-step]')) {
    control.addEventListener('click', () => {
      current = (current + Number(control.dataset.sceneStep) + scenes.length) % scenes.length;
      scenes.forEach((image, i) => { image.hidden = i !== current; });
      document.querySelector('[data-scene-name]').textContent = scenes[current].dataset.scene;
      document.querySelector('[data-scene-count]').textContent = String(current+1).padStart(2,'0');
    });
  }
}

// Preserve bookmarks from the original single-page site.
if (document.body.classList.contains('page-bay')) {
  const oldSections = new Map([
    ['#services', ['services', 'servicios']], ['#approach', ['process', 'proceso']],
    ['#areas', ['service-area', 'ubicacion']], ['#faq', ['faq', 'preguntas']],
    ['#contact', ['contact', 'contacto']]
  ]);
  const section = oldSections.get(location.hash);
  if (section) location.replace(section[document.documentElement.lang === 'es' ? 1 : 0] + '.html' + location.search);
}
