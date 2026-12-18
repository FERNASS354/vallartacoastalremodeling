(() => {
  const es = document.documentElement.lang === 'es';
  const t = (en, spanish) => es ? spanish : en;
  const translations = [...document.querySelectorAll('.languages a')];
  const query = new URLSearchParams(location.search);
  const finder = document.querySelector('.finder');

  if (finder) {
    const field = finder.querySelector('input');
    const panel = finder.querySelector('#matches');
    const feedback = panel.querySelector('[role="status"]');
    const list = panel.querySelector('ul');
    const fullHint=field.placeholder;
    const setHint=()=>{field.placeholder=field.clientWidth<285 ? t('Try “AC repair”','Ej. “minisplit”') : fullHint;};
    const normalize = s => s.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .replace(/a\/c/g,'ac').replace(/[^a-z0-9]+/g,' ')
      .replace(/\b(aires? acondicionados?|air condition(?:ing|ers?)|air con)\b/g,'ac')
      .replace(/\bmini ?splits?\b/g,'minisplit')
      .replace(/\b(reparaciones|arreglos?|arreglar|reparar|reparacion|repairs?|fix)\b/g,'repair')
      .replace(/\b(mantenimiento|maintenance)\b/g,'maintenance')
      .replace(/\b(limpieza|lavado|limpiar|lavar|cleaning|clean)\b/g,'cleaning')
      .replace(/\b(remodelaciones|remodelacion|remodelar|remodeling|remodelling|remodels?)\b/g,'remodel')
      .trim();
    const entries = [...list.children].map(item => ({
      item, title:normalize(item.querySelector('span').firstChild.nodeValue),
      keywords:normalize(item.dataset.keywords), category:normalize(item.dataset.category)
    }));
    let hits = [];
    function search() {
      const text = normalize(field.value);
      const ignore = ['de','del','la','el','en','un','mi','una','los','las','y','a','the','and','for','of','my','need','to','i','servicio','servicios','service','services','necesito','busco','para','cotizar','quiero','cotizacion','precio','quote','price','need','please','get','del','con','with'];
      const parts = text.split(' ').filter(p=>p && !ignore.includes(p));
      const words = parts.length ? parts : [text];
      const score = (entry, includeCategory) => {
        if (entry.title===text) return 100;
        const points = words.map(word => {
          const match = s => word.length < 3 ? s.split(' ').includes(word) : s.includes(word) || (word.length>4 && word.endsWith('s') && s.includes(word.slice(0,-1)));
          return match(entry.title) ? 6 : match(entry.keywords) ? 4 : includeCategory && match(entry.category) ? 1 : 0;
        });
        return points.includes(0) ? 0 : points.reduce((sum,n)=>sum+n,0);
      };
      const rank = includeCategory => entries.map(entry=>[score(entry,includeCategory),entry.item]).filter(([n])=>n>0).sort((a,b)=>b[0]-a[0]);
      // Prefer a specific trade. A category alone still opens up its full range of services.
      const directory = words.length===1 && !['ac','aires'].includes(text);
      hits = text ? rank(directory) : [];
      if(text && !directory && !hits.length)hits=rank(true);
      list.replaceChildren(...hits.map(pair=>pair[1]));
      panel.hidden = !text;
      panel.querySelector('.no-match').hidden = !!hits.length;
      feedback.textContent = hits.length ? t('Services found','Servicios encontrados')+' · '+hits.length :
        t('No match found. Try another word.','Sin resultados. Pruebe otra palabra.');
      list.scrollTop=0;
    }
    field.addEventListener('input',search);
    field.addEventListener('focus',search);
    finder.addEventListener('keydown', e=>{
      if(e.key==='Escape'){field.focus(); panel.hidden=true;}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        const links=[...list.querySelectorAll('a')];
        if (!links.length || panel.hidden) return;
        e.preventDefault();
        const index=links.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1);
        if(index<0)field.focus();else links[Math.min(index,links.length-1)].focus();
      }
    });
    finder.querySelector('form').addEventListener('submit',e=>{
      e.preventDefault();
      search();
      if (hits.length===1) location.assign(hits[0][1].querySelector('a').href);
      else if(hits.length) hits[0][1].querySelector('a').focus();
      else if (!field.value.trim()) {
        const grid=document.querySelector('.trade-grid');
        if(grid)grid.querySelector('a').focus(); else location.assign(e.currentTarget.action);
      } else field.focus();
    });
    for(const event of ['focusin','click']) document.addEventListener(event,e=>{
      if(!finder.contains(e.target))panel.hidden=true;
    });
    finder.hidden=false;
    setHint();
    window.addEventListener('resize',setHint);
  }

  const subjects = [...document.querySelectorAll('.service-row')];
  if (subjects.length) {
    const baseQuote = document.querySelector('.cat-overview .button').href;
    const quoteLinks=[...document.querySelectorAll('header a, .cat-overview .button, .site-footer a')].filter(a=>a.pathname===new URL(baseQuote).pathname && a.origin===location.origin);
    const useSubject = row => {
      for (const other of subjects) if(other!==row)other.open=false;
      for (const a of translations) a.hash=row?.id || '';
      for (const a of quoteLinks) a.href=row?.querySelector('a')?.href || baseQuote;
    };
    const reveal = () => {
      const row=subjects.find(item=>location.hash==='#'+item.id);
      if(row){
        useSubject(row);
        row.open=true;
        row.scrollIntoView({block:'center'});
      } else if(!location.hash) useSubject(null);
    };
    for (const row of subjects) row.addEventListener('toggle',()=>{
      if(row.open){
        useSubject(row);
        history.replaceState(null,'','#'+row.id);
      }else if(!subjects.some(d=>d.open)){
        useSubject(null);
        history.replaceState(null,'',location.pathname+location.search);
      }
    });
    addEventListener('hashchange',reveal);
    reveal();
  }

  const quote = document.querySelector('#bay-quote');
  if (quote) {
    const controls = quote.elements;
    const category = controls.project;
    const task = controls.task;
    const town = controls.location;
    const options = [...task.options];
    const places = [...document.querySelector('#localities').options].map(o=>o.value);
    const fromLink = query.get('project');
    if ([...category.options].some(o=>o.value===fromLink)) category.value=fromLink;
    if (/^\d+$/.test(query.get('area'))) town.value=places[Number(query.get('area'))] || '';
    function loadTasks(code) {
      const subset=options.filter(item=>item.dataset.group===category.value);
      task.replaceChildren(options[0],...subset);
      task.value=subset.some(item=>item.value===code) ? code : '';
      task.disabled=!subset.length;
      document.querySelector('#task-field').hidden=task.disabled;
      document.querySelector('#brief-hint').textContent=category.selectedOptions[0]?.dataset.hint || '';
    }
    function keepSelection() {
      const params=new URLSearchParams();
      if (category.value) params.set('project',category.value);
      if (task.value) params.set('task',task.value);
      if (places.includes(town.value)) params.set('area',places.indexOf(town.value));
      for (const link of translations) link.search=params.toString();
    }
    loadTasks(query.get('task'));
    keepSelection();
    category.addEventListener('change',()=>{loadTasks(''); keepSelection();});
    quote.addEventListener('input',keepSelection);
    quote.querySelector('button').disabled=false;
    quote.addEventListener('submit',event=>{
      event.preventDefault();
      const customer=controls.name.value.trim();
      const place=town.value.trim();
      if (!customer || !place) {
        const bad=customer?town:controls.name;
        bad.value='';bad.reportValidity();
        return;
      }
      const lines=[
        t('Hello Luis, I’m ','Hola Luis, soy ')+customer+'.',
        t('Could I get a free quote for ','¿Me puede cotizar sin costo ')+category.selectedOptions[0].textContent+'?',
        task.value && task.selectedOptions[0].textContent,
        t('Location: ','Ubicación: ')+place,
        controls.details.value.trim()
      ];
      const draft=new URL(quote.action);
      draft.searchParams.set('text',lines.filter(Boolean).join('\n'));
      window.open(draft.href,'_blank','noopener,noreferrer');
    });
  }
  const filter=document.querySelector('.work-filter');
  if (filter) {
    filter.hidden=false;
    const choices=[...filter.querySelectorAll('button')];
    const selectGroup=button=>{
      for(const choice of choices)choice.setAttribute('aria-pressed',String(button===choice));
      const group=button.dataset.filter;
      for(const row of document.querySelectorAll('[data-work]'))row.hidden=!!group && row.dataset.work!==group;
      for(const link of translations)link.hash=group;
    };
    const readGroup=()=>selectGroup(choices.find(b=>b.dataset.filter===location.hash.slice(1)) || choices[0]);
    readGroup();
    window.addEventListener('hashchange',readGroup);
    for(const button of choices)button.addEventListener('click',()=>{
      selectGroup(button);
      const group=button.dataset.filter;
      history.replaceState(null,'',location.pathname+location.search+(group?'#'+group:''));
    });
  }
  const slides=[...document.querySelectorAll('[data-slide]')];
  if(slides.length){
    let active=0;
    document.querySelector('.showcase-tools').hidden=false;
    for(const control of document.querySelectorAll('[data-switch]'))control.addEventListener('click',()=>{
      active=(active+Number(control.dataset.switch)+slides.length)%slides.length;
      slides.forEach((slide,i)=>{slide.hidden=i!==active;});
    });
  }
})();
