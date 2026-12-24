const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width:950px) and (orientation:portrait)');
const pairedProducts = matchMedia('(min-width:700px)');
const lenis = !reduced && !phone.matches && window.Lenis ? new Lenis({lerp:.09,wheelMultiplier:.9}) : null;
const scene = $('.scene'), header = $('header'), stage = $('#accueil');
const intro = $('.intro'), stories = all('.stories article'), foot = $('.foot');
const productPhotos = all('.photo'), productFlight = $('#product-flight');
const flyingProducts = all('#product-flight img');
document.documentElement.classList.add('js');

// Preload all key images during the logo construction splash screen.
(function preloadSplash(){
  const splash = $('#splash');
  if(!splash) return;
  document.documentElement.classList.add('splashing');
  lenis?.stop();

  const assets = [
    'images/logo-mark.webp',
    'images/bag-v3.webp',
    'images/jar-v3.webp',
    'images/ingredients.webp',
    'images/extras-v3.webp',
    'images/carry-v5.webp',
    'images/cacao-v3.webp',
    'images/unbox-v3.webp',
    'images/breakfast-v3.webp'
  ];
  let loaded = 0;
  let finished = false;
  const started = performance.now();
  const minDuration = 3400;

  function dismiss(){
    if(finished) return;
    finished = true;
    const wait = Math.max(0, minDuration - (performance.now() - started));
    setTimeout(()=>{
      splash.classList.add('done');
      document.documentElement.classList.remove('splashing');
      lenis?.start();
      setTimeout(()=>splash.remove(), 800);
    }, wait);
  }

  assets.forEach(src=>{
    const img = new Image();
    img.decoding = 'async';
    const done = ()=>{
      loaded++;
      if(loaded >= assets.length) dismiss();
    };
    img.onload = ()=>{
      if(img.decode) img.decode().catch(()=>{}).finally(done);
      else done();
    };
    img.onerror = done;
    img.src = src;
  });

  // Safety fallback so users on very slow connections are never stuck.
  setTimeout(dismiss, 6000);
})();

for(let i=1;i<=115;i++){
  const dot = document.createElement('i');
  dot.className = 'dust';
  const size = 1+i%4;
  dot.style.cssText = `width:${size}px;height:${size}px;left:${50+Math.sin(i*7)*((i*17)%61)}%;top:${50+Math.cos(i*7)*((i*17)%61)}%;opacity:${.12+i%8*.07}`;
  $('.orbit').append(dot);
}

// The second sheet adds hazelnuts, raisins, sunflower kernels and honey.
const mixes = [[0,2,6,3,1,4,9,7],[4,5,1,7,2,8,10,11,12]];
const positions = [
  [11,14,14,-24],[3,46,10,38],[14,75,13,-32],
  [76,74,15,27],[86,44,9,-37],[27,3,7,30],[58,91,7,-42],
  [7,61,7,20],[82,58,10,0]
];
function ingredient(parent,index,position){
  const [x,y,size,rotation] = position;
  const item = document.createElement('i');
  item.className = 'nut';
  item.ariaHidden = 'true';
  const columns = index < 9 ? 3 : 2;
  if(index >= 9){
    index -= 9;
    item.style.backgroundImage = 'url(images/extras-v3.webp)';
    item.style.backgroundSize = '200% 200%';
  }
  const step = 100/(columns-1);
  Object.assign(item.style,{
    left:x+'%',top:y+'%',width:size+'%',rotate:rotation+'deg',
    backgroundPosition:(index%columns)*step+'% '+Math.floor(index/columns)*step+'%'
  });
  parent.append(item);
  return item;
}
const layers = mixes.map((mix,k)=>mix.map((cell,i)=>{
  ingredient(productPhotos[k],cell,positions[i]);
  return ingredient(scene,cell,positions[i]);
}));
const jar = $('.jar'), pouch = $('.pouch'), glow = $('.light');
const orbit = $('.orbit'), seal = $('.seal'), progress = $('.progress');
const clamp = x => Math.min(1,Math.max(0,x));
const ramp = (p,a,b) => {
  const x = clamp((p-a)/(b-a));
  return x*x*(3-2*x);
};
let distance, landingEnd, layoutHeight, previous, flightOrigins;
function resize(){
  layoutHeight = $('.stage').offsetHeight;
  distance = stage.offsetHeight - layoutHeight;
  const firstPhoto = productPhotos[0].getBoundingClientRect();
  landingEnd = scrollY + firstPhoto.top + firstPhoto.height/2 - layoutHeight*(pairedProducts.matches ? .58 : .8);
  flightOrigins = null;
  previous = -1;
}
resize();
let layoutWidth = innerWidth;
addEventListener('resize',()=>{
  if(phone.matches && innerWidth===layoutWidth) return;
  layoutWidth = innerWidth;
  resize();
});
document.fonts?.ready.then(resize);

function updateProductFlight(){
  const active = !reduced;
  const start = distance*.9;
  productFlight.style.visibility = active && scrollY>=start ? 'visible' : 'hidden';
  flyingProducts[1].style.display = pairedProducts.matches ? '' : 'none';
  if(!active){
    $('#collection').style.setProperty('--heading-opacity',1);
    productPhotos.forEach(photo=>{
      photo.style.setProperty('--package-opacity',1);
      photo.style.setProperty('--ingredient-opacity',1);
      photo.style.setProperty('--ingredient-scale',1);
    });
    return;
  }
  const handoffFinish = distance*.935;
  const travelStart = pairedProducts.matches ? handoffFinish : Math.max(handoffFinish,landingEnd-layoutHeight*.35);
  const travel = ramp(scrollY,travelStart,landingEnd);
  const ingredientProgress = pairedProducts.matches
    ? ramp(scrollY,landingEnd-layoutHeight*.55,landingEnd-layoutHeight*.2)
    : ramp(scrollY,landingEnd-layoutHeight*.25,landingEnd-layoutHeight*.05);
  $('#collection').style.setProperty('--heading-opacity',ramp(scrollY,landingEnd-layoutHeight*.16,landingEnd));
  if(scrollY<start) flightOrigins = null;
  if(scrollY>=start && scrollY<=handoffFinish){
    flightOrigins = [jar,pouch].map(item=>item.getBoundingClientRect());
  } else if(!flightOrigins && scrollY>handoffFinish){
      const width = scene.offsetWidth*1.08;
      const height = scene.offsetHeight*.8*1.08;
      const middleY = layoutHeight*.5;
      flightOrigins = [0,1].map(i=>({
        left:innerWidth*.5+(pairedProducts.matches ? (i===0 ? -.45 : .45)*width : 0)-width/2,
        top:middleY-height/2,width,height
      }));
  }
  productPhotos.forEach((photo,i)=>{
    if(!pairedProducts.matches && i===1){
      photo.style.setProperty('--package-opacity',1);
      photo.style.setProperty('--ingredient-opacity',1);
      photo.style.setProperty('--ingredient-scale',1);
      return;
    }
    photo.style.setProperty('--package-opacity',travel>=1 ? 1 : 0);
    photo.style.setProperty('--ingredient-opacity',ingredientProgress);
    photo.style.setProperty('--ingredient-scale',.55+.45*ingredientProgress);
    if(productFlight.style.visibility==='hidden') return;
    const target = photo.getBoundingClientRect();
    const from = flightOrigins[i];
    const toTop = target.top+target.height*.08;
    const toHeight = target.height*.84;
    const moving = flyingProducts[i];
    moving.style.left = from.left+(target.left-from.left)*travel+'px';
    moving.style.top = from.top+(toTop-from.top)*travel+'px';
    moving.style.width = from.width+(target.width-from.width)*travel+'px';
    moving.style.height = from.height+(toHeight-from.height)*travel+'px';
    moving.style.filter = phone.matches ? 'none' : `drop-shadow(${14-7*travel}px ${30-15*travel}px ${20-10*travel}px rgba(${Math.round(24+18*travel)},${Math.round(6+10*travel)},${Math.round(8*travel)},${.5-.18*travel}))`;
    moving.style.opacity = travel>=1 ? 0 : 1;
  });
}

function frame(time){
  lenis?.raf(time);
  const p = clamp(scrollY/distance);
  header.classList.toggle('solid',scrollY>30);
  if(p!==previous){
    previous = p;
    const mobile = phone.matches;
    const handoff = !reduced;
    const move = ramp(p,.38,.73);
    const pair = handoff && pairedProducts.matches ? ramp(p,.86,.9) : 0;
    const jarSettle = handoff ? ramp(p,.86,.9) : 0;
    const turn = Math.sin(Math.PI*move);
    const zoom = ramp(p,.01,.3)-.6*ramp(p,.84,1);
    const entry = ramp(p,.015,.15);
    const amount = [ramp(p,.105,.24)-ramp(p,.36,.495),ramp(p,.61,.76)-(handoff ? ramp(p,.78,.86) : 0)];
    const motion = reduced ? 0 : 1;
    const offset = mobile ? 0 : -44*move+22*pair;
    const scale = 1+motion*(zoom*.13-turn*.1);
    scene.style.transform = `translateX(${offset}vw) scale(${scale})`;
    scene.style.top = handoff && mobile ? 70-20*(pairedProducts.matches ? pair : ramp(p,.78,.9))+'%' : '';
    scene.style.opacity = handoff ? 1-ramp(p,.9,.935) : 1;
    progress.style.transform = 'scaleX('+p+')';
    glow.style.opacity = move;
    orbit.style.transform = 'rotate('+motion*p*105+'deg)';
    seal.style.transform = 'rotate('+motion*p*28+'deg)';
    orbit.style.opacity = seal.style.opacity = handoff ? 1-ramp(p,.8,.9) : 1;
    const blend = ramp(p,.48,.63);
    pouch.style.opacity = handoff && p>=.9 ? 0 : Math.max(1-ramp(move,.5,.87),pair);
    jar.style.opacity = handoff && p>=.9 ? 0 : ramp(move,.13,.5);
    pouch.ariaHidden = blend>.5;
    jar.ariaHidden = blend<=.5;
    pouch.style.transform = `translateX(${30*turn+45*pair}%) rotate(${motion*(10-zoom*12+20*move)*(1-pair)}deg) scale(${1-.3*turn})`;
    jar.style.transform = `translateX(${-30*turn-45*pair}%) rotate(${motion*(-14*(1-move)-6+5*ramp(p,.75,1))*(1-jarSettle)}deg) scale(${1-.3*turn})`;
    layers.forEach((group,k)=>group.forEach((item,i)=>{
      const t = ramp(p,.425+i*.017,.55+i*.017);
      const v = (k ? 1-t : t)*(1-.58*turn)*(handoff ? 1-ramp(p,.8,.9) : 1);
      const depth = (i%3+1)/3;
      const x = (positions[i][0]-45)*(.28*turn+.05*zoom);
      const y = (positions[i][1]-45)*turn*.22 + Math.sin(p*6+i)*depth*4;
      item.style.opacity = v;
      if(motion) item.style.transform = `translate(${x*8}%,${y*8}%) rotate(${(p*110+turn*65)*depth}deg) scale(${.55+.45*v})`;
    }));
    intro.style.opacity = foot.style.opacity = 1-entry;
    intro.style.translate = '0 '+(-32*entry*motion)+'px';
    intro.inert = foot.inert = entry>.6;
    stories.forEach((card,i)=>{
      const v = amount[i];
      card.style.opacity = v;
      card.inert = !v;
      card.style.transform = reduced ? '' : mobile ? `translateY(${(1-v)*42}px)` : `translateX(${(1-v)*(i===1?24:-24)}%)`;
    });
  }
  updateProductFlight();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function menu(open){
  header.classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',open);
}
$('#menu').onclick = () => menu(!header.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape') menu(false)});
document.addEventListener('click',e=>{
  if(header.classList.contains('open') && !header.contains(e.target)) menu(false);
});
const closeMenuOnScroll = () => {if(header.classList.contains('open')) menu(false)};
addEventListener('scroll',closeMenuOnScroll,{passive:true});
addEventListener('wheel',closeMenuOnScroll,{passive:true});
addEventListener('touchmove',closeMenuOnScroll,{passive:true});
function quickDiscover(){
  const paired = pairedProducts.matches;
  const target = $('#collection').offsetTop;
  if(reduced){
    if(lenis) lenis.scrollTo(target,{immediate:true});
    else scrollTo(0,target);
    return;
  }
  if(document.querySelector('.quick-backdrop')) return;
  const backdrop = document.createElement('div');
  backdrop.className = 'quick-backdrop';
  backdrop.style.background = getComputedStyle($('.stage')).background;
  document.body.append(backdrop);
  if(lenis) lenis.scrollTo(target,{immediate:true});
  else scrollTo(0,target);
  requestAnimationFrame(()=>{
    updateProductFlight();
    const duration = 1050;
    backdrop.animate([
      {opacity:1,offset:0},{opacity:1,offset:.18},{opacity:0,offset:1}
    ],{duration,easing:'ease-in-out',fill:'forwards'}).finished.then(()=>backdrop.remove());
    flyingProducts.slice(0,paired ? 2 : 1).forEach((moving,i)=>{
      const rect = moving.getBoundingClientRect();
      const x = innerWidth*(paired ? (i===0 ? .34 : .66) : .5)-(rect.left+rect.width/2);
      const y = innerHeight*(paired ? .4 : .32)-(rect.top+rect.height/2);
      moving.animate([
        {transform:`translate(${x}px,${y}px) scale(1.05)`,opacity:0,offset:0},
        {transform:`translate(${x}px,${y}px) scale(1.05)`,opacity:1,offset:.2},
        {transform:'none',opacity:1,offset:1}
      ],{duration,easing:'cubic-bezier(.16,1,.3,1)'});
    });
    productPhotos.slice(0,paired ? 2 : 1).forEach(photo=>photo.querySelectorAll('.nut').forEach(item=>{
      item.animate([{opacity:0,scale:.55},{opacity:1,scale:1}],
        {duration:350,delay:650,easing:'ease-out',fill:'backwards'});
    }));
  });
}
all('a[href^="#"]').forEach(link => link.onclick = e => {
  e.preventDefault();
  menu(false);
  if(link.matches('.intro .cta')){
    quickDiscover();
    return;
  }
  const target = link.hash==='#histoire' ? distance*.26 : $(link.hash).offsetTop;
  if(lenis) lenis.scrollTo(target,{duration:1.1});
  else scrollTo(0,target);
});

// A distinct cart line for each recipe and weight.
const prices = [{'250 g':79,'500 g':119},{'250 g':59,'500 g':99,'1 kg':189}];
const productImages = ['images/jar-v3.webp','images/bag-v3.webp'];
const products = all('.product');
const variants = {};
let cart = {};
const drawer = $('dialog[aria-labelledby="basketTitle"]');
const film = $('#film');
const player = film.querySelector('video');
const download = film.querySelector('a');
all('[data-film]').forEach(button=>{
  button.onclick = ()=>{
    $('#film-title').textContent = button.classList.contains('dark') ? 'Hejo Power Dark' : 'Granola Premium';
    download.hidden = true;
    download.href = player.src = button.dataset.film;
    lenis?.stop();
    film.showModal();
    // Native controls remain available if the browser requires another tap.
    player.play().catch(()=>{ if(player.error) download.hidden = false });
  };
});
player.onerror = ()=>{ if(film.open) download.hidden = false };
film.querySelector('button').onclick = ()=>film.close();
film.onclick = event=>{
  const box = film.getBoundingClientRect();
  if(event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom) film.close();
};
film.onclose = ()=>{
  player.pause();
  player.removeAttribute('src');
  player.load();
  lenis?.start();
};
const flights = new Map();
const badge = $('#count');
let itemCount = 0;

// Persist the order immediately. Only the visible counter waits for each landing.
function updateBadge(){
  let visible = itemCount;
  for(const quantity of flights.values()) visible -= quantity;
  badge.textContent = visible;
}
function flyToCart(card,quantity,onArrival){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches || !card.animate) return onArrival();
  const photo = card.querySelector('.photo');
  const bounds = photo.getBoundingClientRect();
  const target = $('#cart svg').getBoundingClientRect();
  const endX = target.left+target.width/2;
  const endY = target.top+target.height/2;
  // The product can be above the viewport when the customer has scrolled to its controls.
  const visible = bounds.top+bounds.height/2 > header.offsetHeight+45;
  const origin = visible ? bounds : card.querySelector('.cta').getBoundingClientRect();
  const x = origin.left+origin.width/2;
  const y = origin.top+origin.height/2;
  const height = visible ? bounds.height*.84 : 78;
  const sprite = document.createElement('div');
  sprite.className = 'cart-flight';
  sprite.ariaHidden = 'true';
  Object.assign(sprite.style,{
    backgroundImage:getComputedStyle(photo,'::before').backgroundImage,
    width:height*.76+'px',height:height+'px',
    left:x-height*.38+'px',top:y-height/2+'px'
  });
  document.body.append(sprite);
  if(visible) photo.classList.add('lifting');
  const dx = endX-x, dy = endY-y;
  const bend = dx < 140 ? Math.min(48,(innerWidth-endX)*.3) : 42;
  const frames = Array.from({length:41},(_,i)=>{
    const t = i/40;
    const arc = 4*t*(1-t);
    const scale = 1-(1-12/height)*t;
    const tx = dx*t+bend*arc;
    const ty = dy*t-Math.min(80,-dy*.12)*arc;
    return {
      transform:`translate3d(${tx}px,${ty}px,0) rotate(${-14*arc}deg) scale(${scale})`,
      opacity:Math.min(1,(1-t)*15)
    };
  });
  const flight = sprite.animate(frames,{duration:850,easing:'cubic-bezier(.38,.05,.58,.98)',fill:'forwards'});
  flights.set(flight,quantity);
  flight.onfinish = flight.oncancel = ()=>{
    sprite.remove();
    photo.classList.remove('lifting');
    onArrival();
    if(!flights.delete(flight)) return;
    updateBadge();
    $('#cart').animate([
      {transform:'scale(1)'},{transform:'scale(1.09)',backgroundColor:'#c59b4f55',offset:.35},
      {transform:'scale(.98)',offset:.7},{transform:'scale(1)'}
    ],{duration:360,easing:'ease-out'});
    badge.animate([{transform:'translateY(0)'},{transform:'translateY(-4px) scale(1.2)'},{transform:'translateY(0)'}],300);
  };
}
function step(value,change,label){
  const control = document.createElement('div');
  control.className = 'step';
  control.innerHTML = '<button aria-label="Diminuer">−</button><output></output><button aria-label="Augmenter">+</button>';
  const output = control.querySelector('output');
  output.textContent = value;
  control.querySelectorAll('button').forEach((btn,i)=>{
    btn.ariaLabel += ' · '+label;
    btn.onclick = ()=>{
      value = Math.max(1,value+(i?1:-1));
      output.textContent = value;
      change(value);
    };
  });
  return control;
}
products.forEach((card,i)=>{
  const name = card.querySelector('h3').textContent;
  card.insertAdjacentHTML('beforeend',`
    <div class="weights"><output class="price"></output></div>
    <div class="buy">
      <button class="cta" type="button" aria-label="Ajouter au panier">
        <span class="add-label"><svg><use href="#bag"/></svg>Ajouter au panier</span>
        <span class="added-label" aria-hidden="true">Ajouté <svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" pathLength="1"/></svg></span>
      </button>
    </div>`);
  let selected, quantity = 1;
  const price = card.querySelector('.price');
  Object.entries(prices[i]).forEach(([weight,dh],j)=>{
    const key = i+'-'+j;
    variants[key] = {name,weight,dh,image:productImages[i]};
    const btn = document.createElement('button');
    btn.textContent = weight;
    price.before(btn);
    btn.onclick = ()=>{
      selected = key;
      card.querySelectorAll('.weights button').forEach(b=>b.setAttribute('aria-pressed',b===btn));
      price.textContent = dh+' DH';
    };
    if(!j) btn.click();
    else btn.setAttribute('aria-pressed',false);
  });
  card.querySelector('.buy').prepend(step(1,q=>quantity=q,name));
  const addButton = card.querySelector('.cta');
  let lastClick = 0, resetButton;
  addButton.onclick = ()=>{
    const click = ++lastClick;
    clearTimeout(resetButton);
    addButton.classList.remove('added','adding');
    // Restart the sheen on a second tap, without interrupting either flight.
    void addButton.offsetWidth;
    addButton.classList.add('adding');
    cart[selected] = (cart[selected]||0)+quantity;
    flyToCart(card,quantity,()=>{
      if(click !== lastClick) return;
      addButton.classList.replace('adding','added');
      resetButton = setTimeout(()=>addButton.classList.remove('added'),1150);
    });
    render();
  };
  if(!reduced && matchMedia('(hover:hover)').matches){
    card.onpointermove = e=>{
      const r = card.getBoundingClientRect();
      card.style.transform = `rotateX(${(.5-(e.clientY-r.top)/r.height)*7}deg) rotateY(${((e.clientX-r.left)/r.width-.5)*9}deg)`;
    };
    card.onpointerleave = ()=>card.style.transform='';
  }
});
try {
  const saved = JSON.parse(localStorage.getItem('hejo-cart'));
  for(const [id,n] of Object.entries(saved||{})){
    if(Object.hasOwn(variants,id)&&Number.isSafeInteger(n)&&n>0) cart[id]=n;
  }
} catch {}
function openCart(){
  for(const flight of flights.keys()) flight.cancel();
  flights.clear();
  updateBadge();
  menu(false);
  lenis?.stop();
  drawer.showModal();
  drawer.focus({preventScroll:true});
}
$('#cart').onclick = openCart;
$('#close').onclick = ()=>drawer.close();
drawer.onclose = ()=>lenis?.start();
drawer.onclick = e=>{if(e.clientX<drawer.getBoundingClientRect().left) drawer.close()};
function totals(){
  let count=0,sum=0;
  for(const [id,n] of Object.entries(cart)){
    count+=n;
    sum+=variants[id].dh*n;
  }
  itemCount=count;
  updateBadge();
  $('#total').textContent=sum+' DH';
  $('form').hidden=!count;
  try {localStorage.setItem('hejo-cart',JSON.stringify(cart))} catch {}
}
function suggestionCards(indices){
  const suggestions = document.createElement('div');
  suggestions.className = 'empty-products';
  indices.forEach(i=>{
    const id = i+'-0';
    const {name,weight,dh,image} = variants[id];
    const item = document.createElement('div');
    item.className = 'empty-product';
    const photo = document.createElement('img');
    photo.src = image;
    photo.alt = '';
    const details = document.createElement('div');
    details.className = 'empty-product-info';
    const title = document.createElement('strong');
    title.textContent = name;
    const variant = document.createElement('span');
    variant.textContent = weight+' · '+dh+' DH';
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'empty-add';
    add.textContent = 'Ajouter';
    add.setAttribute('aria-label','Ajouter '+name+' '+weight+' au panier');
    add.onclick = ()=>{
      cart[id] = (cart[id]||0)+1;
      render();
      drawer.focus({preventScroll:true});
    };
    details.append(title,variant);
    item.append(photo,details,add);
    suggestions.append(item);
  });
  return suggestions;
}
function render(){
  const lines = $('#lines');
  lines.replaceChildren();
  const hasItems = Object.keys(cart).length > 0;
  if(!hasItems){
    const empty = document.createElement('div');
    empty.className = 'empty-cart';
    empty.innerHTML = '<p class="empty-title">Votre panier est vide.</p><p class="empty-intro">Choisissez votre granola préféré pour commencer.</p>';
    empty.append(suggestionCards(products.map((_,i)=>i)));
    lines.append(empty);
  }
  for(const [id,n] of Object.entries(cart)){
    const {name,weight,dh,image} = variants[id];
    const line = document.createElement('div');
    line.className='line';
    line.innerHTML = `<img class="line-img" src="${image}" alt="${name}"><div class="line-info"><strong>${name}</strong><div class="row">${weight} · ${dh} DH / unité <b>${dh*n} DH</b></div><div class="row"><button class="remove">Retirer</button></div></div>`;
    const remove = line.querySelector('button');
    remove.onclick = ()=>{delete cart[id];render()};
    remove.before(step(n,q=>{
      cart[id]=q;
      line.querySelector('b').textContent=q*dh+' DH';
      totals();
    },name+' '+weight));
    lines.append(line);
  }
  if(hasItems){
    const missing = products.map((_,i)=>i).filter(i=>!Object.keys(cart).some(id=>id.startsWith(i+'-')));
    if(missing.length){
      const more = document.createElement('div');
      more.className = 'cart-suggestions';
      const title = document.createElement('h4');
      title.textContent = 'Ajouter un autre granola';
      more.append(title,suggestionCards(missing));
      lines.append(more);
    }
  }
  totals();
}
render();
$('form').onsubmit = e=>{
  e.preventDefault();
  if(!Object.keys(cart).length) return;
  const data = new FormData(e.target);
  const message = ['Bonjour Hejo Granola !','Je souhaite passer cette commande :','',
    ...Object.entries(cart).map(([id,n])=>{
      const {name,weight,dh} = variants[id];
      return `• ${name} (${weight}) × ${n} — ${dh*n} DH`;
    }),'','*Total : '+$('#total').textContent+'*','',
    'Nom complet : '+data.get('nom').trim(),'Ville : '+data.get('ville').trim(),
    'Adresse de livraison : '+data.get('adresse').trim()
  ].join('\n');
  window.open('https://wa.me/212689097234?text='+encodeURIComponent(message),'_blank','noopener,noreferrer');
};




