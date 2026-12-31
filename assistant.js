(() => {
  'use strict';
  const host=document.querySelector('.portrait-assistant');
  if(!host) return;
  const canvas=host.querySelector('canvas');
  const bubble=host.querySelector('.assistant-bubble');
  const text=host.querySelector('.assistant-text');
  const live=host.querySelector('.assistant-live');
  const choices=host.querySelector('.assistant-choices');
  const contact=host.querySelector('.assistant-contact');
  const avatar=host.querySelector('.assistant-avatar');
  const muteButton=host.querySelector('.assistant-mute');
  const dialog=document.querySelector('.lightbox');
  const slot=dialog?.querySelector('.lightbox-assistant-slot');
  const home=host.parentElement;
  const sandboxPage=document.body?.dataset.page==='sandbox';
  let timer=0, arrivalTimer=0, contextTimer=0, contextFrame=0, token=0;
  let currentText='', cardText='', currentContext='', introduced=sandboxPage, showChoices=true, showContact=false;
  let pendingSpeech=null, muted=false, currentWork=null, workArrived=false, workTimer=0, gazeTimer=0, fadeTimer=0, fades=false;
  const told=new Set();
  const hoverDevice=matchMedia('(hover:hover) and (pointer:fine)');
  try { muted=localStorage.getItem('portfolio-assistant-muted')==='true'; } catch { /* The control also works without storage. */ }
  const greeting=sandboxPage
    ? 'Это моя песочница. Здесь интерактивные эффекты, которые можно добавить на сайт или в приложение.'
    : `Привет, я Данил. Это моё портфолио.${matchMedia('(max-height:700px)').matches ? '' : ' Сайты можно открыть, ролики покрутить.'}`;
  const contactSection=document.getElementById('contact');
  const messages={
    hero:greeting,
    websites:hoverDevice.matches
      ? 'Наведи на любую работу, и я скажу, что в ней посмотреть.'
      : 'Остановись на любой работе, и я скажу, что в ней посмотреть.',
    cards:'Здесь карточки для маркетплейсов. Выбери категорию или открой карточку, и я расскажу о её оформлении.',
    motion:'Для Chromatic я придумал пластинку, которая меняет форму в ритме букв. Разверни афишу и потяни вбок, чтобы перемотать анимацию.',
    forma:'Один лепесток превращается в цветок, а из него вырастает айдентика фестиваля FORMA. Это мой независимый концепт для Figma.',
    lego:'Я собрал из LEGO камеру, ретрокомпьютер и ракету. Разверни ролик и потяни вбок, чтобы рассмотреть, как они превращаются друг в друга.',
    pingPong:'Здесь ритм задаёт мяч. Проследи за белой линией стола. Она делит табло на две половины перед матчболом.',
    kitkat:'Идея пришла из рабочих чатов. Два восклицательных знака превращаются в кнопку паузы, а потом в две палочки KitKat.',
    iris:'Для IRIS 50 я собрал диафрагму из девяти лепестков. В середине ролика видно, как они сходятся в крошечное отверстие.',
    kick:'Я придумал этот сэмплер и собрал его в Blender. Свет под клавишами показывает ритм даже без звука.',
    aura:'Для Terre d’Hermès я поставил флакон на песчаник. Посмотри, как по-разному свет скользит по матовой крышке и зеркальному металлу.',
    nike:'Я разобрал Air Max 1 на четыре слоя. Сначала отходит протектор, затем из окна в подошве выдвигается воздушная вставка.',
    misc:'Здесь частицы, связи, ткань, линза и 3D-локация. Эти эффекты можно добавить на сайт или в приложение.',
    kinetic:'Потяни точку в UX/UI. Она потянет соседние, а затем надпись вернётся на место. На телефоне нажми «Попробовать».',
    particle:'Проведи курсором по имени, чтобы рассыпать частицы. Убери курсор, и они соберутся обратно. На телефоне нажми «Попробовать».',
    cloth:'Схвати серебристую ткань и потяни. Складки двигаются с инерцией, а после отпускания успокаиваются. На телефоне нажми «Попробовать».',
    lens:'Это жидкое стекло. Оно следует за курсором и преломляет буквы. Нажми на стекло, чтобы изменить форму. На телефоне нажми «Попробовать».',
    portal:'Загляни в Backrooms, там кейвмен. Нажми на портал или потяни его край. Ходи через WASD и поворачивай взгляд мышью. На телефоне двигай джойстик и осматривайся пальцем.',
    footer:contactSection ? 'Спасибо, что заглянул.' : 'Спасибо, что посмотрел мои работы. Заходи ещё, я буду добавлять новые проекты и эксперименты. Если хочешь обсудить проект, напиши мне в Telegram.'
  };
  const siteLines={
    'gazprom-arena':'Выбери сектор. Камера пролетит над трибунами и покажет вид с места.',
    skat:'Дойди до карточки. Кольцо там крутится, а камень меняется.',
    reshim:'Пролистай до чата. Там видно, как поручение получает цену и срок.',
    brainlook:'Это коммерческое предложение. Листай вниз, маскот доведёт тебя до сметы.',
    opushka:'Прокрути вниз. Дом разберётся до свай и соберётся обратно.',
    host:'Здесь всё держится на улыбке Константина. Остальное я убрал в темноту.',
    massiv:'Найди разрез дома. Точки на нём показывают, что внутри.',
    barber:'Фотографии чёрно-белые, жёлтый цвет один. Он ведёт к записи.',
    meow:'Посмотри на бровь на первом экране. Там виден каждый волосок.',
    skorohod:'Попробуй собрать заказ. Размер выбирается прямо в каталоге.'
  };
  const works=sandboxPage ? [] : [...document.querySelectorAll('.website-work')].map(element=>
    ({element,id:element.getAttribute('href')?.match(/sites\/([\w-]+)/)?.[1]})).filter(({id})=>siteLines[id]);
  const areas=[
    ['portal',document.getElementById('scene-portal')],
    ['lens',document.getElementById('glass-lens')],
    ['cloth',document.getElementById('metal-cloth')],
    ['kinetic',document.getElementById('kinetic')],
    ['particle',document.getElementById('particle-text')],
    ['websites',document.getElementById('websites')],
    ['cards',document.getElementById('cards')],
    ['forma',document.getElementById('figma-forma')],
    ['lego',document.getElementById('lego')],
    ['pingPong',document.getElementById('ping-pong')],
    ['kitkat',document.getElementById('kitkat')],
    ['iris',document.getElementById('iris')],
    ['kick',document.getElementById('kick')],
    ['motion',document.getElementById('motion')],
    ['nike',document.getElementById('nike')],
    ['aura',document.getElementById('aura')],
    ['misc',document.getElementById('misc')],
    ['footer',contactSection],
    ['hero',document.querySelector('.hero-sequence')]
  ].filter(([,element])=>element);
  function detectContext() {
    const footer=document.querySelector('.footer');
    if(footer && footer.getBoundingClientRect().top<innerHeight &&
       scrollY+innerHeight>=document.documentElement.scrollHeight-24) return 'footer';
    const center=innerHeight*.48;
    for(const [key,element] of areas) {
      const bounds=element.getBoundingClientRect();
      if(bounds.top<=center && bounds.bottom>center) return key;
    }
    return '';
  }
  function syncMute() {
    host.dataset.muted=String(muted);
    if(muteButton) {
      muteButton.textContent=muted?'Говори':'Помолчи';
      muteButton.setAttribute('aria-label',muted?'Включить реплики помощника':'Выключить реплики помощника');
    }
    avatar.setAttribute('aria-label',muted?'Помощник молчит. Реплики включаются кнопкой «Говори»':sandboxPage?'Рассказать об этом эффекте':'Открыть помощника');
  }
  function look(target,delay=0) {
    clearTimeout(gazeTimer);
    if(delay) gazeTimer=setTimeout(()=>canvas.portrait?.look(target),delay);
    else canvas.portrait?.look(target);
  }
  function stop() {
    clearTimeout(timer); clearTimeout(fadeTimer); token++;
    if(canvas.portrait) canvas.portrait.speaking=false;
    host.dataset.typing='false';
  }
  function finish(value) {
    stop();
    if(muted) return;
    text.textContent=value; live.textContent=value;
    choices.hidden=!showChoices;
    if(contact) contact.hidden=!showContact;
    if(fades) fadeLater();
  }
  // A line nobody asked for leaves by itself, so it does not stay over the works.
  function fadeLater() {
    fadeTimer=setTimeout(()=> { if(host.matches(':hover,:focus-within')) fadeLater(); else close(); },5000);
  }
  // Short words stay with the next word, so they never hang at a line end.
  function bindShortWords(value) {
    return value.replace(/(?<![\p{L}\p{N}])(и|а|в|к|с|у|о|я|на|по|до|от|из|за|не|для|при|без|что|как) /giu,'$1\u00a0');
  }
  // The whole line is laid out at once and letters appear in place, so words never jump to another line.
  const shown=document.createTextNode('');
  const rest=document.createElement('span');
  rest.className='assistant-rest';
  function reveal(value,count) {
    if(rest.parentNode!==text) text.replaceChildren(shown,rest);
    shown.data=value.slice(0,count); rest.textContent=value.slice(count);
  }
  function say(value,withChoices=true,withContact=false,subject=null,instant=false) {
    if(muted || document.hidden) return;
    if(document.documentElement.dataset.motion!=='off' &&
       (document.documentElement.dataset.portraitEntry==='pending' || canvas.dataset.entry==='playing')) {
      pendingSpeech=[value,withChoices,withContact,subject,instant]; return;
    }
    pendingSpeech=null;
    const hello=!introduced && value!==greeting ? 'Привет, я Данил. ' : '';
    value=bindShortWords(hello+value);
    introduced=true;
    stop(); currentText=value; showChoices=withChoices; showContact=withContact;
    bubble.hidden=false; avatar.setAttribute('aria-expanded','true');
    choices.hidden=true; if(contact) contact.hidden=true;
    reveal(value,0); live.textContent='';
    if(document.documentElement.dataset.motion==='off') { finish(value); return; }
    look(subject);
    if(instant) { finish(value); look(null,1400); return; }
    // Look at the work first, then turn to the visitor after the opening phrase.
    const opening=value.slice(hello.length).search(/[.!?]\s/)+1;
    const turnAt=hello.length+(opening>0 ? opening : Math.round((value.length-hello.length)*.6));
    const id=token; let index=0;
    host.dataset.typing='true';
    const type=()=> {
      if(id!==token || muted) return;
      if(document.hidden) { finish(value); return; }
      reveal(value,++index);
      if(subject && index===turnAt) look('viewer');
      if(canvas.portrait) canvas.portrait.speaking=true;
      if(index>=value.length) { finish(value); if(subject) look(null,900); return; }
      const character=value[index-1];
      if(/[.!?]/.test(character)) {
        if(canvas.portrait) canvas.portrait.speaking=false;
        timer=setTimeout(type,260);
      } else timer=setTimeout(type,character===','?90:18);
    };
    if(subject) timer=setTimeout(type,380); else type();
  }
  function close() {
    pendingSpeech=null; currentWork=null; delete host.dataset.work;
    look(null);
    clearTimeout(arrivalTimer); clearTimeout(contextTimer);
    stop(); bubble.hidden=true;
    if(contact) contact.hidden=true;
    avatar.setAttribute('aria-expanded','false');
  }
  function sayContext(key, automatic=false) {
    if(!messages[key]) return;
    fades=automatic && key!=='hero';
    const withChoices=(!automatic && ['hero','websites','cards'].includes(key)) || (sandboxPage && key==='misc');
    say(messages[key],withChoices,key==='footer' && !contactSection,filmSubjects[key] ? document.getElementById(filmSubjects[key]) : null);
  }
  const filmSubjects={motion:'motion',forma:'figma-forma',lego:'lego',pingPong:'ping-pong',kitkat:'kitkat',iris:'iris',kick:'kick',aura:'aura',nike:'nike',footer:'contact-button'};
  function sayCard() { fades=false; say(cardText,false,false,dialog?.querySelector('#lightbox-image')); }
  function sayWork(work) {
    if(muted || document.hidden || dialog?.open || cardText) return;
    if(currentWork===work && !bubble.hidden) return;
    clearTimeout(workTimer); close();
    currentContext='websites'; host.dataset.section='websites';
    currentWork=work; workArrived=false; host.dataset.work=work.id;
    const again=told.has(work.id); told.add(work.id);
    fades=true;
    say(siteLines[work.id],false,false,work.element,again);
  }
  function nearestWork() {
    const middle=innerHeight*.42;
    let nearest=null, distance=innerHeight*.26;
    for(const work of works) {
      const box=work.element.getBoundingClientRect();
      const offset=Math.abs(box.top+box.height/2-middle);
      if(offset<distance) { nearest=work; distance=offset; }
    }
    return nearest;
  }
  // Keyboard focus scrolls smoothly, so a focused work may still be on its way into view.
  function keepsWork() {
    if(!currentWork || bubble.hidden) return false;
    const box=currentWork.element.getBoundingClientRect();
    if(box.bottom>=innerHeight*.12 && box.top<=innerHeight*.8) { workArrived=true; return true; }
    return !workArrived && currentWork.element.matches(':focus-visible');
  }
  // Touch screens have no hover, so the work where scrolling stops is described once.
  function followScroll() {
    if(!works.length) return;
    if(currentWork && !bubble.hidden && !keepsWork()) close();
    if(hoverDevice.matches) return;
    clearTimeout(workTimer);
    workTimer=setTimeout(()=> {
      if(muted || dialog?.open || detectContext()!=='websites') return;
      const work=nearestWork();
      if(work && work!==currentWork && !told.has(work.id)) sayWork(work);
    },420);
  }
  function updateContext() {
    contextFrame=0;
    if(document.hidden || dialog?.open || cardText) { clearTimeout(contextTimer); return; }
    const next=detectContext();
    if(next===currentContext) return;
    if(keepsWork()) return;
    close(); currentContext=next; host.dataset.section=next;
    if(!next || muted || sandboxPage || ['motion','forma','lego','pingPong','kitkat','aura','nike','iris','kick'].includes(next)) return;
    if(next==='websites' && !hoverDevice.matches && works.length) return;
    contextTimer=setTimeout(()=> {
      if(!muted && !document.hidden && !dialog?.open && detectContext()===next) {
        const focused=works.find(({element})=>element.matches(':focus-visible'));
        if(next==='websites' && focused) sayWork(focused); else sayContext(next,true);
      }
    },600);
  }
  function requestContext() {
    if(!contextFrame) contextFrame=requestAnimationFrame(updateContext);
  }
  const speakAfterArrival=()=> {
    if(!pendingSpeech || muted) return;
    clearTimeout(arrivalTimer);
    arrivalTimer=setTimeout(()=> {
      if(!pendingSpeech || muted || document.hidden) return;
      say(...pendingSpeech);
    },320);
  };
  canvas.addEventListener('portrait-ready',()=> {
    canvas.portrait.speaking=!muted && host.dataset.typing==='true' && !bubble.hidden;
  });
  canvas.addEventListener('portrait-entered',speakAfterArrival);
  document.addEventListener('portrait-entry-fallback',speakAfterArrival);
  host.querySelector('.assistant-close').addEventListener('click',()=> { clearTimeout(workTimer); close(); });
  muteButton?.addEventListener('click',()=> {
    muted=!muted;
    try { localStorage.setItem('portfolio-assistant-muted',String(muted)); } catch { /* Keep the current choice in this page. */ }
    close(); syncMute();
    if(!muted && !sandboxPage) {
      currentContext=detectContext(); host.dataset.section=currentContext;
      cardText?sayCard():sayContext(currentContext || 'hero');
    }
  });
  avatar.addEventListener('click',()=> {
    if(muted) { muteButton?.focus(); return; }
    if(!bubble.hidden) { close(); return; }
    currentContext=detectContext(); host.dataset.section=currentContext;
    cardText?sayCard():sayContext(currentContext || (sandboxPage?'misc':'hero'));
  });
  host.addEventListener('keydown',event=> {
    if(event.key==='Escape' && !bubble.hidden && !dialog?.open) { close(); avatar.focus(); }
  });
  host.querySelectorAll('[data-assistant-topic]').forEach(button=>button.addEventListener('click',()=> {
    const topic=button.dataset.assistantTopic;
    fades=false;
    if(topic==='help') {
      say(sandboxPage
        ? 'Двигай мышью или потяни эффект. На телефоне нажми «Попробовать» у эффекта, а в Backrooms просто коснись портала. Нажми на мою голову, если нужна подсказка о текущем эффекте.'
        : 'Нажми на превью, чтобы открыть работу. В Motion и 3D разверни ролик и потяни вбок для перемотки.'); return;
    }
    document.getElementById(topic)?.scrollIntoView({behavior:document.documentElement.dataset.motion==='off'?'auto':'smooth'});
    sayContext(topic);
  }));
  for(const [key,element] of areas.filter(([key])=>!sandboxPage && ['kinetic','particle','cloth','lens','portal'].includes(key))) {
    const explain=()=> {
      if(muted || dialog?.open || currentContext===key && !bubble.hidden) return;
      close(); currentContext=key; host.dataset.section=key; sayContext(key);
    };
    element.addEventListener('focusin',explain);
    element.querySelector('canvas')?.addEventListener('pointerdown',explain);
  }
  for(const work of works) {
    work.element.addEventListener('pointerenter',event=> {
      if(event.pointerType!=='mouse') return;
      clearTimeout(workTimer);
      if(muted) { look(work.element); return; }
      workTimer=setTimeout(()=>sayWork(work),380);
    });
    work.element.addEventListener('pointerleave',event=> {
      if(event.pointerType!=='mouse') return;
      clearTimeout(workTimer);
      if(muted) look(null);
    });
    work.element.addEventListener('focus',()=> {
      if(work.element.matches(':focus-visible')) sayWork(work);
    });
  }
  document.addEventListener('motion-preference-change',()=> {
    if(host.dataset.typing==='true') finish(currentText);
    if(pendingSpeech && !muted && document.documentElement.dataset.motion==='off') {
      say(...pendingSpeech);
    }
  });
  document.addEventListener('visibilitychange',()=> {
    if(document.hidden && host.dataset.typing==='true') finish(currentText);
    if(!document.hidden) {
      requestContext();
      if(pendingSpeech && !muted && canvas.dataset.entry!=='playing' && document.documentElement.dataset.portraitEntry!=='pending') speakAfterArrival();
    }
  });
  document.addEventListener('portfolio-card-open',event=> {
    if(!slot) return;
    close(); cardText=event.detail.comment || `Открой изображение «${event.detail.title}», чтобы рассмотреть его оформление.`;
    host.dataset.context='card'; host.dataset.activeCard=event.detail.id;
    slot.append(host); sayCard();
    if(canvas.portrait) { canvas.portrait.visible=true; canvas.portrait.resize(); if(!muted) canvas.portrait.nod(); }
  });
  document.addEventListener('portfolio-card-close',()=> {
    close(); cardText='';
    delete host.dataset.context; delete host.dataset.activeCard;
    home.append(host);
    if(canvas.portrait) { canvas.portrait.visible=true; canvas.portrait.resize(); }
    currentContext=detectContext(); host.dataset.section=currentContext;
  });
  window.addEventListener('scroll',()=> { requestContext(); followScroll(); },{passive:true});
  window.addEventListener('resize',requestContext,{passive:true});
  syncMute(); requestContext();
})();
