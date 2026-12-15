(() => {
  const dialog=document.querySelector('.gallery-dialog');
  if (!dialog || typeof dialog.showModal!=='function') return;
  const es=document.documentElement.lang==='es';
  const links=[...document.querySelectorAll('[data-gallery-photo]')];
  const heading=dialog.querySelector('#gallery-dialog-title');
  const image=dialog.querySelector('.gallery-full');
  const note=dialog.querySelector('.gallery-dialog-note');
  const steps=dialog.querySelectorAll('[data-photo-step]');
  const video=document.createElement('video');
  video.controls=true;
  video.playsInline=true;
  video.preload='none';
  video.muted=true;
  video.className='gallery-full';
  video.hidden=true;
  image.after(video);
  const fallback=document.createElement('a');
  fallback.textContent=es?'Abrir video':'Open video';
  fallback.className='text-link';
  fallback.hidden=true;
  video.after(fallback);
  let items=[],pos=0,origin,request,objectUrl;
  function clearVideo(){
    request?.abort();
    video.pause();
    video.removeAttribute('src');
    video.load();
    if(objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl=null;
    fallback.hidden=true;
  }
  // Small, on-demand files. A local blob also supports seeking on previews without Range requests.
  async function play(link){
    const current=new AbortController();
    request=current;
    video.poster=link.querySelector('img').src;
    video.setAttribute('aria-label',heading.textContent);
    fallback.href=link.href;
    try{
      const r=await fetch(link.href,{signal:current.signal});
      if(!r.ok)throw Error(r.status);
      const data=await r.blob();
      if(current.signal.aborted)return;
      objectUrl=URL.createObjectURL(data);
      video.src=objectUrl;
    }catch(error){
      if(current.signal.aborted)return;
      video.src=link.href;
    }
    video.play().catch(()=>{if(!current.signal.aborted && video.error)fallback.hidden=false;});
  }
  video.addEventListener('error',()=>{if(video.getAttribute('src'))fallback.hidden=false;});
  function show(index){
    clearVideo();
    pos=(index+items.length)%items.length;
    const a=items[pos],movie=a.dataset.kind==='video';
    const hasAudio=movie && a.hasAttribute('data-audio');
    heading.textContent=a.closest('article').querySelector('.gallery-card-title').textContent;
    video.hidden=!movie;
    image.hidden=movie;
    video.muted=!hasAudio;
    if(movie)play(a);
    else{
      image.alt=a.querySelector('img').alt;
      image.src=a.href;
    }
    const example=a.querySelector('.gallery-example')?.textContent;
    const kind=movie
      ? (hasAudio?(es?'Video con audio':'Video with sound'):(es?'Video sin audio':'Silent video'))
      : example;
    note.textContent=[kind,(pos+1)+' / '+items.length].filter(Boolean).join(' · ');
    for(const b of steps)b.hidden=items.length<2;
  }
  for(const a of links){
    a.setAttribute('aria-haspopup','dialog');
    a.addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
      event.preventDefault();
      origin=a;
      items=links.filter(b=>b.closest('.work-grid,.project-grid')===a.closest('.work-grid,.project-grid')&&!b.closest('[hidden]'));
      dialog.showModal();
      show(items.indexOf(a));
    });
  }
  for(const b of steps)b.addEventListener('click',()=>show(pos+Number(b.dataset.photoStep)));
  dialog.querySelector('.gallery-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
  dialog.addEventListener('keydown',event=>{
    if(event.target===video || items.length<2)return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      show(pos+(event.key==='ArrowLeft'?-1:1));
    }
  });
  dialog.addEventListener('close',()=>{clearVideo();origin?.focus({preventScroll:true});});
})();
