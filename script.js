const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width:950px) and (orientation:portrait)');
const lenis = !reduced && window.Lenis ? new Lenis({lerp:.09,wheelMultiplier:.9}) : null;
const scene = $('.scene'), header = $('header'), stage = $('#accueil');
const intro = $('.intro'), stories = all('.stories article'), foot = $('.foot');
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
  if(i<5) ingredient(all('.photo')[k],cell,positions[i]);
  return ingredient(scene,cell,positions[i]);
}));
const jar = $('.jar'), pouch = $('.pouch'), glow = $('.light');
const orbit = $('.orbit'), seal = $('.seal'), progress = $('.progress');
const clamp = x => Math.min(1,Math.max(0,x));
const ramp = (p,a,b) => {
  const x = clamp((p-a)/(b-a));
  return x*x*(3-2*x);
};
let distance, previous;
function resize(){
  distance = stage.offsetHeight - $('.stage').offsetHeight;
  previous = -1;
}
resize();
addEventListener('resize',resize);

function frame(time){
  lenis?.raf(time);
  const p = clamp(scrollY/distance);
  header.classList.toggle('solid',scrollY>30);
  if(p!==previous){
    previous = p;
    const mobile = phone.matches;
    const move = ramp(p,.38,.73);
    const turn = Math.sin(Math.PI*move);
    const zoom = ramp(p,.01,.3)-.6*ramp(p,.84,1);
    const entry = ramp(p,.015,.15);
    const amount = [ramp(p,.105,.24)-ramp(p,.36,.495),ramp(p,.61,.76)];
    const motion = reduced ? 0 : 1;
    const offset = mobile ? 0 : -44*move;
    const scale = 1+motion*(zoom*.13-turn*.1);
    scene.style.transform = `translateX(${offset}vw) scale(${scale})`;
    progress.style.transform = 'scaleX('+p+')';
    glow.style.opacity = move;
    orbit.style.transform = 'rotate('+motion*p*105+'deg)';
    seal.style.transform = 'rotate('+motion*p*28+'deg)';
    const blend = ramp(p,.48,.63);
    pouch.style.opacity = 1-ramp(move,.5,.87);
    jar.style.opacity = ramp(move,.13,.5);
    pouch.ariaHidden = blend>.5;
    jar.ariaHidden = blend<=.5;
    pouch.style.transform = `translateX(${30*turn}%) rotate(${motion*(10-zoom*12+20*move)}deg) scale(${1-.3*turn})`;
    jar.style.transform = `translateX(${-30*turn}%) rotate(${motion*(-14*(1-move)-6+5*ramp(p,.75,1))}deg) scale(${1-.3*turn})`;
    layers.forEach((group,k)=>group.forEach((item,i)=>{
      const t = ramp(p,.425+i*.017,.55+i*.017);
      const v = (k ? 1-t : t)*(1-.58*turn);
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
all('a[href^="#"]').forEach(link => link.onclick = e => {
  e.preventDefault();
  menu(false);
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
function render(){
  const lines = $('#lines');
  lines.textContent = Object.keys(cart).length ? '' : 'Votre panier est vide.';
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




