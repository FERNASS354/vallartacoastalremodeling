const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');

if (menuToggle && mainNav) {
  const openLabel = menuToggle.getAttribute('aria-label');
  const closeLabel = document.documentElement.lang === 'es' ? 'Cerrar navegación' : 'Close navigation';

  function setMenu(open) {
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? closeLabel : openLabel);
    mainNav.classList.toggle('open', open);
  }

  menuToggle.addEventListener('click', () => {
    setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
  });
  mainNav.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuToggle.focus();
    }
  });

  const previousLinks = [...mainNav.querySelectorAll('[data-legacy-fragment]')];
  if (previousLinks.length) {
    function redirectPreviousSection() {
      const link = previousLinks.find(item => item.dataset.legacyFragment === location.hash);
      if (link) location.replace(link.href);
    }

    window.addEventListener('hashchange', redirectPreviousSection);
    redirectPreviousSection();
  }
}
const year=document.querySelector('#year');if(year)year.textContent=new Date().getFullYear();
document.querySelector('#project-form')?.addEventListener('submit',event=>{event.preventDefault();const form=new FormData(event.currentTarget);const spanish=document.documentElement.lang==='es';const name=spanish?'Hola, mi nombre es':'Hello, my name is';const location=spanish?'Ubicación de la propiedad':'Property location';const type=spanish?'Tipo de proyecto':'Project type';const details=spanish?'Detalles del proyecto':'Project details';const message=[`${name} ${form.get('name')}.`,`${location}: ${form.get('location')}.`,`${type}: ${form.get('project')}.`,form.get('details')?`${details}: ${form.get('details')}`:''].filter(Boolean).join('\n');window.open(`https://wa.me/523228897268?text=${encodeURIComponent(message)}`,'_blank','noopener,noreferrer')});
