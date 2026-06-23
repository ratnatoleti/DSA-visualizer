/* ============================================================
   DSA VISUALIZER PRO — script.js
   Vanilla JS. No frameworks, no build step.
   ============================================================ */

(() => {
'use strict';

/* ============================================================
   1. NAVIGATION DATA MODEL
   ============================================================ */
const NAV = {
  linear: {
    title: 'Linear Data Structures',
    sub: 'Sequences with a clear order — each element has at most one predecessor and successor.',
    items: [
      { id:'array', title:'Array', badge:'O(1) access', desc:'Fixed-order contiguous storage with index-based access.' },
      { id:'linkedlist', title:'Linked List', badge:'3 variants', desc:'Nodes linked by pointers — singly, doubly, or circular.', children:[
        { id:'singly', title:'Singly Linked List', desc:'Each node points to the next. One direction, NULL-terminated.' },
        { id:'doubly', title:'Doubly Linked List', desc:'Each node points both forward and backward.' },
        { id:'circular', title:'Circular Linked List', desc:'The tail points back to the head, forming a loop.' },
      ]},
      { id:'stack', title:'Stack', badge:'LIFO', desc:'Last in, first out. Push and pop from the same end.' },
      { id:'queue', title:'Queue', badge:'4 variants', desc:'First in, first out — and its specialized cousins.', children:[
        { id:'simple', title:'Simple Queue', desc:'Classic FIFO queue: enqueue at rear, dequeue from front.' },
        { id:'circular_q', title:'Circular Queue', desc:'Fixed-size queue that wraps the rear back to index 0.' },
        { id:'priority', title:'Priority Queue', desc:'Elements served by priority, not arrival order.' },
        { id:'deque', title:'Deque', desc:'Double-ended queue — insert or remove from either end.' },
      ]},
      { id:'hashtable', title:'Hash Table', badge:'O(1) avg', desc:'Key-value storage using a hash function, with collision handling.' },
    ]
  },
  nonlinear: {
    title:'Non-Linear Data Structures',
    sub:'Branching and connected relationships — elements can have multiple predecessors or successors.',
    items: [
      { id:'binarytree', title:'Binary Tree', badge:'Hierarchical', desc:'Each node has up to two children — no ordering rule.' },
      { id:'bst', title:'Binary Search Tree', badge:'Ordered', desc:'Left subtree < node < right subtree, for fast lookup.' },
      { id:'avl', title:'AVL Tree', badge:'Self-balancing', desc:'A BST that rotates itself to stay balanced after every change.' },
      { id:'heap', title:'Heap', badge:'2 variants', desc:'A complete binary tree maintaining a min or max ordering.', children:[
        { id:'minheap', title:'Min Heap', desc:'Parent is always smaller than its children.' },
        { id:'maxheap', title:'Max Heap', desc:'Parent is always larger than its children.' },
      ]},
      { id:'trie', title:'Trie', badge:'Prefix tree', desc:'A tree of characters built for fast prefix lookups.' },
      { id:'graph', title:'Graph', badge:'BFS / DFS', desc:'Vertices connected by edges — model any network.' },
    ]
  },
  algorithms: {
    title:'Algorithms',
    sub:'Step-by-step procedures for sorting and searching, animated one comparison at a time.',
    items: [
      { id:'sorting', title:'Sorting Algorithms', badge:'6 algorithms', desc:'Bubble, Selection, Insertion, Merge, Quick, and Heap Sort.', children:[
        { id:'bubble', title:'Bubble Sort', desc:'Repeatedly swap adjacent out-of-order elements.' },
        { id:'selection', title:'Selection Sort', desc:'Repeatedly select the minimum and move it into place.' },
        { id:'insertion', title:'Insertion Sort', desc:'Build a sorted prefix by inserting one element at a time.' },
        { id:'merge', title:'Merge Sort', desc:'Divide into halves, sort each, then merge them back together.' },
        { id:'quick', title:'Quick Sort', desc:'Partition around a pivot, then recurse on each side.' },
        { id:'heapsort', title:'Heap Sort', desc:'Build a max heap, then repeatedly extract the maximum.' },
      ]},
      { id:'searching', title:'Searching Algorithms', badge:'2 algorithms', desc:'Linear and binary search, side by side.', children:[
        { id:'linearsearch', title:'Linear Search', desc:'Scan every element in order until a match is found.' },
        { id:'binarysearch', title:'Binary Search', desc:'Halve the search space each step on a sorted array.' },
      ]},
    ]
  }
};

// flat lookup: itemId -> {catId, item, parentItem?}
const ITEM_INDEX = {};
Object.entries(NAV).forEach(([catId, cat]) => {
  cat.items.forEach(item => {
    ITEM_INDEX[item.id] = { catId, item };
    if (item.children) {
      item.children.forEach(child => {
        ITEM_INDEX[child.id] = { catId, item: child, parentItem: item };
      });
    }
  });
});

/* ============================================================
   2. APP STATE + ROUTER
   ============================================================ */
const state = {
  view: 'home',      // home | category | subtype | visualizer | complexity | about
  catId: null,
  itemId: null,       // top-level item (may have children)
  subId: null,        // child id if drilled into a subtype
};

const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

function showView(name){
  $$('.view').forEach(v => v.hidden = true);
  const el = $('#view-' + name);
  if (el) { el.hidden = false; }
}

function navigate(target, extra = {}){
  if (target === 'home'){
    state.view = 'home'; state.catId = null; state.itemId = null; state.subId = null;
    showView('home');
  } else if (target === 'category'){
    state.view = 'category'; state.catId = extra.id; state.itemId = null; state.subId = null;
    renderCategory(extra.id);
    showView('category');
  } else if (target === 'item'){
    const entry = ITEM_INDEX[extra.id];
    if (!entry) return;
    if (entry.item.children){
      state.view = 'subtype'; state.catId = entry.catId; state.itemId = extra.id; state.subId = null;
      renderSubtype(extra.id);
      showView('subtype');
    } else {
      state.view = 'visualizer'; state.catId = entry.catId; state.itemId = extra.id; state.subId = null;
      openVisualizer(extra.id);
      showView('visualizer');
    }
  } else if (target === 'sub'){
    const entry = ITEM_INDEX[extra.id];
    state.view = 'visualizer'; state.catId = entry.catId; state.itemId = entry.parentItem.id; state.subId = extra.id;
    openVisualizer(extra.id);
    showView('visualizer');
  } else if (target === 'complexity'){
    state.view = 'complexity';
    showView('complexity');
    initComplexityView();
  } else if (target === 'about'){
    state.view = 'about';
    showView('about');
  }
  updateBreadcrumb();
  updateSidebarActive();
  window.scrollTo({ top:0, behavior:'smooth' });
  closeSidebarMobile();
}

function updateBreadcrumb(){
  const bc = $('#breadcrumb');
  const parts = [];
  parts.push(`<span class="crumb" data-nav="home">Home</span>`);
  if (state.catId){
    const cat = NAV[state.catId];
    const isCurrent = state.view === 'category';
    parts.push(`<span class="crumb-sep">/</span><span class="crumb ${isCurrent?'is-current':''}" data-nav="category" data-id="${state.catId}">${cat.title}</span>`);
  }
  if (state.itemId){
    const entry = ITEM_INDEX[state.itemId];
    const isCurrent = state.view === 'subtype' || (state.view==='visualizer' && !state.subId);
    parts.push(`<span class="crumb-sep">/</span><span class="crumb ${isCurrent?'is-current':''}" data-nav="item" data-id="${state.itemId}">${entry.item.title}</span>`);
  }
  if (state.subId){
    const entry = ITEM_INDEX[state.subId];
    parts.push(`<span class="crumb-sep">/</span><span class="crumb is-current" data-nav="sub" data-id="${state.subId}">${entry.item.title}</span>`);
  }
  if (state.view === 'complexity') parts.push(`<span class="crumb-sep">/</span><span class="crumb is-current">Complexity Analyzer</span>`);
  if (state.view === 'about') parts.push(`<span class="crumb-sep">/</span><span class="crumb is-current">About</span>`);
  bc.innerHTML = parts.join('');
}

function updateSidebarActive(){
  $$('.sidebar-item').forEach(b => b.classList.remove('is-active'));
  if (state.view === 'home') $('.sidebar-item[data-nav="home"]')?.classList.add('is-active');
  if (state.view === 'complexity') $('.sidebar-item[data-nav="complexity"]')?.classList.add('is-active');
  if (state.view === 'about') $('.sidebar-item[data-nav="about"]')?.classList.add('is-active');
  if (state.catId) $(`.sidebar-item[data-nav="category"][data-id="${state.catId}"]`)?.classList.add('is-active');
  renderSidebarTree();
}

function renderSidebarTree(){
  const wrap = $('#sidebarTree');
  if (!state.catId){ wrap.innerHTML = ''; return; }
  const cat = NAV[state.catId];
  let html = `<p class="tree-group-label">${cat.title}</p>`;
  cat.items.forEach(item => {
    const activeTop = state.itemId === item.id && !state.subId ? 'is-active' : '';
    html += `<button class="tree-item ${activeTop}" data-nav="item" data-id="${item.id}">${item.title}</button>`;
    if (item.children && state.itemId === item.id){
      item.children.forEach(c => {
        const activeSub = state.subId === c.id ? 'is-active' : '';
        html += `<button class="tree-item ${activeSub}" style="padding-left:36px" data-nav="sub" data-id="${c.id}">${c.title}</button>`;
      });
    }
  });
  wrap.innerHTML = html;
}

function renderCategory(catId){
  const cat = NAV[catId];
  $('#categoryTitle').textContent = cat.title;
  $('#categorySub').textContent = cat.sub;
  const grid = $('#categoryGrid');
  grid.innerHTML = cat.items.map(item => `
    <button class="item-card" data-nav="item" data-id="${item.id}">
      <span class="item-badge">${item.badge}</span>
      <h3>${item.title}</h3>
      <p>${item.desc}</p>
      <div class="item-foot"><span>${item.children ? item.children.length + ' types' : 'Open visualizer'}</span><strong>→</strong></div>
    </button>
  `).join('');
}

function renderSubtype(itemId){
  const entry = ITEM_INDEX[itemId];
  $('#subtypeTitle').textContent = entry.item.title;
  $('#subtypeSub').textContent = entry.item.desc;
  const grid = $('#subtypeGrid');
  grid.innerHTML = entry.item.children.map(c => `
    <button class="item-card" data-nav="sub" data-id="${c.id}">
      <span class="item-badge">Visualizer</span>
      <h3>${c.title}</h3>
      <p>${c.desc}</p>
      <div class="item-foot"><span>Open visualizer</span><strong>→</strong></div>
    </button>
  `).join('');
}

// Event delegation for all [data-nav] elements
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-nav]');
  if (!el) return;
  e.preventDefault();
  const target = el.getAttribute('data-nav');
  const id = el.getAttribute('data-id');
  navigate(target, { id });
});

$('#exploreBtn').addEventListener('click', () => {
  $('.category-grid').scrollIntoView({ behavior:'smooth', block:'start' });
});

/* ============================================================
   3. THEME TOGGLE
   ============================================================ */
function initTheme(){
  const saved = localStorage.getItem('dsa-theme');
  const theme = saved || 'dark';
  applyTheme(theme);
  $('#themeToggle').addEventListener('click', () => {
    const cur = document.body.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });
}
function applyTheme(theme){
  document.body.setAttribute('data-theme', theme);
  localStorage.setItem('dsa-theme', theme);
  $('#iconMoon').style.display = theme === 'dark' ? 'block' : 'none';
  $('#iconSun').style.display = theme === 'dark' ? 'none' : 'block';
}

/* ============================================================
   4. SIDEBAR TOGGLE (mobile)
   ============================================================ */
function closeSidebarMobile(){
  $('#sidebar').classList.remove('is-open');
  $('#sidebarScrim').classList.remove('is-open');
}
$('#sidebarToggle').addEventListener('click', () => {
  $('#sidebar').classList.toggle('is-open');
  $('#sidebarScrim').classList.toggle('is-open');
});
$('#sidebarScrim').addEventListener('click', closeSidebarMobile);

/* ============================================================
   5. TOASTS
   ============================================================ */
function toast(msg, type='info'){
  const stack = $('#toastStack');
  const el = document.createElement('div');
  el.className = 'toast' + (type === 'error' ? ' toast-error' : '');
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition='opacity .25s'; setTimeout(()=>el.remove(), 250); }, 2400);
}

/* ============================================================
   6. EXECUTION CONSOLE
   ============================================================ */
const Console = {
  history: [],
  log(op, stateStr, time, space){
    $('#consoleOp').textContent = op;
    $('#consoleState').textContent = stateStr;
    if (time) $('#consoleTime').textContent = time;
    if (space) $('#consoleSpace').textContent = space;
    this.history.push(op);
    this.renderHistory();
  },
  renderHistory(){
    const wrap = $('#consoleHistory');
    wrap.innerHTML = this.history.slice(-60).map(h => `<div class="hist-line"><span class="ok">✔</span> ${h}</div>`).reverse().join('');
  },
  reset(){
    this.history = [];
    $('#consoleOp').textContent = '— idle —';
    $('#consoleState').textContent = '[]';
    $('#consoleHistory').innerHTML = '';
    $('#consoleTime').textContent = 'O(1)';
    $('#consoleSpace').textContent = 'O(1)';
  }
};

/* ============================================================
   7. HERO CANVAS — animated network graph / floating nodes
   ============================================================ */
function initHeroCanvas(){
  const canvas = $('#heroCanvas');
  const ctx = canvas.getContext('2d');
  let w, h, nodes;
  const NODE_COUNT = 38;

  function resize(){
    const rect = canvas.parentElement.getBoundingClientRect();
    w = canvas.width = rect.width * devicePixelRatio;
    h = canvas.height = rect.height * devicePixelRatio;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
  }
  function makeNodes(){
    nodes = Array.from({ length: NODE_COUNT }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.25 * devicePixelRatio,
      vy: (Math.random() - 0.5) * 0.25 * devicePixelRatio,
      r: (Math.random() * 1.6 + 1.2) * devicePixelRatio
    }));
  }
  const cyan = getComputedStyle(document.documentElement).getPropertyValue('--cyan').trim() || '#5EE6D9';

  function tick(){
    ctx.clearRect(0,0,w,h);
    for (const n of nodes){
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > w) n.vx *= -1;
      if (n.y < 0 || n.y > h) n.vy *= -1;
    }
    const maxDist = 150 * devicePixelRatio;
    for (let i=0;i<nodes.length;i++){
      for (let j=i+1;j<nodes.length;j++){
        const a = nodes[i], b = nodes[j];
        const dx = a.x-b.x, dy=a.y-b.y;
        const d = Math.sqrt(dx*dx+dy*dy);
        if (d < maxDist){
          ctx.strokeStyle = hexToRgba(cyan, (1 - d/maxDist) * 0.22);
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
        }
      }
    }
    for (const n of nodes){
      ctx.fillStyle = hexToRgba(cyan, 0.55);
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI*2); ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  function hexToRgba(hex, alpha){
    hex = hex.replace('#','');
    if (hex.length===3) hex = hex.split('').map(c=>c+c).join('');
    const r = parseInt(hex.substr(0,2),16), g = parseInt(hex.substr(2,2),16), b = parseInt(hex.substr(4,2),16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  resize(); makeNodes();
  window.addEventListener('resize', () => { resize(); makeNodes(); });
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    requestAnimationFrame(tick);
  }
}

// cursor-tracked glow on category cards
document.addEventListener('mousemove', (e) => {
  const card = e.target.closest?.('.cat-card');
  if (!card) return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
  card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
});

/* ============================================================
   8. VISUALIZER DISPATCH
   ============================================================ */
const VISUALIZERS = {}; // id -> { title, desc, complexities:[{label,val}], mount(stageEl, controlsEl) }
let currentTeardown = null;

function registerVisualizer(id, def){ VISUALIZERS[id] = def; }

function openVisualizer(id){
  const def = VISUALIZERS[id];
  const stage = $('#vizStage');
  const controls = $('#vizControls');
  if (currentTeardown){ try{ currentTeardown(); }catch(e){} currentTeardown = null; }
  stage.innerHTML = '';
  controls.innerHTML = '';
  Console.reset();

  if (!def){
    $('#vizTitle').textContent = ITEM_INDEX[id]?.item.title || 'Visualizer';
    $('#vizDesc').textContent = 'This visualizer is coming soon.';
    $('#vizComplexity').innerHTML = '';
    stage.innerHTML = `<div class="stage-empty">// visualizer not yet implemented</div>`;
    return;
  }
  $('#vizTitle').textContent = def.title;
  $('#vizDesc').textContent = def.desc;
  $('#vizComplexity').innerHTML = (def.complexities || []).map(c => `<span class="pill">${c.label} <strong>${c.val}</strong></span>`).join('');
  const teardown = def.mount(stage, controls);
  if (typeof teardown === 'function') currentTeardown = teardown;
}

/* ============================================================
   9. CONTROL-BUILDING HELPERS (used by every visualizer)
   ============================================================ */
function ctrlGroup(label, innerHTML){
  return `<div class="ctrl-group">${label ? `<span class="ctrl-group-label">${label}</span>` : ''}${innerHTML}</div>`;
}
function ctrlInput(id, placeholder, type='text'){
  return `<input class="ctrl-input" id="${id}" type="${type}" placeholder="${placeholder}">`;
}
function ctrlBtn(id, label, opts={}){
  const cls = ['ctrl-btn', opts.variant ? opts.variant : ''].join(' ').trim();
  return `<button class="${cls}" id="${id}">${label}${opts.shortcut ? `<span style="opacity:.5;font-size:11px">${opts.shortcut}</span>` : ''}</button>`;
}
function ctrlHint(text){ return `<p class="ctrl-hint">${text}</p>`; }
function ctrlDivider(){ return `<div class="ctrl-divider"></div>`; }

function fmtState(val){
  if (Array.isArray(val)) return JSON.stringify(val);
  return String(val);
}

/* ============================================================
   10. COMPLEXITY ANALYZER
   ============================================================ */
const COMPLEXITY_CLASSES = [
  { key:'O(1)',        fn: n => 1,                 color:'#6FE0A0', label:'Constant' },
  { key:'O(log n)',    fn: n => Math.log2(Math.max(n,1)), color:'#5EE6D9', label:'Logarithmic' },
  { key:'O(n)',        fn: n => n,                 color:'#9D8DF1', label:'Linear' },
  { key:'O(n log n)',  fn: n => n*Math.log2(Math.max(n,1)), color:'#F2A65A', label:'Linearithmic' },
  { key:'O(n²)',       fn: n => n*n,               color:'#F2685A', label:'Quadratic' },
  { key:'O(2ⁿ)',       fn: n => Math.pow(2, Math.min(n,30)), color:'#EC4899', label:'Exponential' },
];
let complexityInit = false;
function initComplexityView(){
  const nInput = $('#nInput');
  const nValue = $('#nValue');
  const legend = $('#complexityLegend');
  legend.innerHTML = COMPLEXITY_CLASSES.map(c => `<span class="legend-chip"><span class="legend-swatch" style="background:${c.color}"></span>${c.key} — ${c.label}</span>`).join('');

  function render(){
    const n = parseInt(nInput.value, 10);
    nValue.textContent = n;
    drawComplexityChart(n);
    const tbody = $('#complexityTable tbody');
    tbody.innerHTML = COMPLEXITY_CLASSES.map(c => `<tr><td>${c.label}</td><td>${c.key}</td><td>${Math.round(c.fn(n)).toLocaleString()}</td></tr>`).join('');
  }
  if (!complexityInit){
    nInput.addEventListener('input', render);
    complexityInit = true;
  }
  render();
}

function drawComplexityChart(N){
  const svg = $('#complexityChart');
  const W = 760, H = 420, padL = 50, padB = 36, padT = 16, padR = 16;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const maxN = Math.max(N, 2);
  const maxVal = Math.max(...COMPLEXITY_CLASSES.map(c => c.fn(maxN)), 1);

  const isLight = document.body.getAttribute('data-theme') === 'light';
  const gridColor = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(148,163,184,0.10)';
  const textColor = isLight ? '#5B6573' : '#9AA3B2';

  let svgContent = '';
  // grid lines
  for (let i=0;i<=5;i++){
    const y = padT + plotH - (plotH * i/5);
    svgContent += `<line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" stroke="${gridColor}" stroke-width="1"/>`;
    svgContent += `<text x="${padL-8}" y="${y+4}" text-anchor="end" font-size="10" fill="${textColor}" font-family="JetBrains Mono, monospace">${Math.round(maxVal*i/5).toLocaleString()}</text>`;
  }
  svgContent += `<line x1="${padL}" y1="${padT+plotH}" x2="${W-padR}" y2="${padT+plotH}" stroke="${gridColor}" stroke-width="1.5"/>`;
  svgContent += `<text x="${padL}" y="${H-8}" font-size="10" fill="${textColor}" font-family="JetBrains Mono, monospace">N=1</text>`;
  svgContent += `<text x="${W-padR}" y="${H-8}" text-anchor="end" font-size="10" fill="${textColor}" font-family="JetBrains Mono, monospace">N=${maxN}</text>`;

  COMPLEXITY_CLASSES.forEach(c => {
    const pts = [];
    const steps = 60;
    for (let i=0;i<=steps;i++){
      const n = 1 + (maxN-1) * (i/steps);
      const val = c.fn(n);
      const x = padL + plotW * (i/steps);
      const y = padT + plotH - (plotH * Math.min(val/maxVal,1));
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    svgContent += `<polyline points="${pts.join(' ')}" fill="none" stroke="${c.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
    const curVal = c.fn(N);
    const cx = padL + plotW * Math.min((N-1)/(maxN-1 || 1), 1);
    const cy = padT + plotH - (plotH * Math.min(curVal/maxVal,1));
    svgContent += `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${c.color}" stroke="${isLight?'#fff':'#0B0E14'}" stroke-width="2"/>`;
  });
  const markerX = padL + plotW * Math.min((N-1)/(maxN-1 || 1), 1);
  svgContent += `<line x1="${markerX}" y1="${padT}" x2="${markerX}" y2="${padT+plotH}" stroke="${gridColor}" stroke-width="1" stroke-dasharray="4 3"/>`;

  svg.innerHTML = svgContent;
}

/* ============================================================
   EXPORTS for other script sections (sorting/trees/etc loaded below)
   ============================================================ */
window.__dsa = { $, $$, NAV, ITEM_INDEX, state, toast, Console, navigate,
  registerVisualizer, ctrlGroup, ctrlInput, ctrlBtn, ctrlHint, ctrlDivider, fmtState };

/* ============================================================
   11. SHARED ANIMATION HELPER
   ============================================================ */
const sleep = ms => new Promise(res => setTimeout(res, ms));

/* ============================================================
   12. ARRAY VISUALIZER
   ============================================================ */
registerVisualizer('array', {
  title: 'Array',
  desc: 'Fixed-order, contiguous, index-addressed storage. Insert/delete in the middle shifts every element after it.',
  complexities: [
    { label:'Access', val:'O(1)' }, { label:'Search', val:'O(n)' },
    { label:'Insert/Delete (end)', val:'O(1)' }, { label:'Insert/Delete (mid)', val:'O(n)' },
  ],
  mount(stage, controls){
    let arr = [10, 20, 30, 40, 50];
    let busy = false;

    controls.innerHTML = `
      ${ctrlGroup('Insert', `
        ${ctrlInput('arrVal','value', 'number')}
        <div class="ctrl-row">${ctrlBtn('btnInsBegin','Begin')}${ctrlBtn('btnInsEnd','End')}</div>
        <div class="ctrl-row">${ctrlInput('arrIdx','index','number')}${ctrlBtn('btnInsIdx','At Index')}</div>
      `)}
      ${ctrlDivider()}
      ${ctrlGroup('Delete', `
        <div class="ctrl-row">${ctrlBtn('btnDelBegin','Begin')}${ctrlBtn('btnDelEnd','End')}</div>
        <div class="ctrl-row">${ctrlInput('arrDelIdx','index','number')}${ctrlBtn('btnDelIdx','At Index')}</div>
      `)}
      ${ctrlDivider()}
      ${ctrlGroup('Query', `
        <div class="ctrl-row">${ctrlInput('arrSearch','search value','number')}${ctrlBtn('btnSearch','Find')}</div>
        <div class="ctrl-row">${ctrlInput('arrUpdIdx','index','number')}${ctrlInput('arrUpdVal','new value','number')}</div>
        ${ctrlBtn('btnUpdate','Update Value')}
      `)}
      ${ctrlDivider()}
      ${ctrlGroup('Whole-array', `
        <div class="ctrl-row">${ctrlBtn('btnTraverse','Traverse')}${ctrlBtn('btnReverse','Reverse')}</div>
        <div class="ctrl-row">${ctrlBtn('btnSort','Sort')}${ctrlBtn('btnClear','Clear', {variant:'danger'})}</div>
      `)}
      ${ctrlHint('Indices are 0-based. Operations animate one step at a time.')}
    `;

    function render(highlights = {}){
      if (arr.length === 0){
        stage.innerHTML = `<div class="stage-empty">// array is empty — try Insert End</div>`;
        return;
      }
      stage.innerHTML = `<div class="arr-row">${arr.map((v,i) => {
        let cls = 'arr-cell';
        if (highlights.active === i) cls += ' hl-active';
        if (highlights.found === i) cls += ' hl-found';
        if (highlights.sorted && highlights.sorted.includes(i)) cls += ' hl-sorted';
        if (highlights.pop === i) cls += ' pop-in';
        return `<div class="${cls}">${v}<span class="idx">${i}</span></div>`;
      }).join('')}</div>`;
    }

    function logOp(op){ Console.log(op, fmtState(arr), null, null); }

    async function withBusy(fn){
      if (busy) return; busy = true;
      $$('.ctrl-btn', controls).forEach(b => b.disabled = true);
      try { await fn(); } finally {
        busy = false;
        $$('.ctrl-btn', controls).forEach(b => b.disabled = false);
      }
    }

    $('#btnInsBegin', controls).onclick = () => withBusy(async () => {
      const v = parseInt($('#arrVal', controls).value);
      if (isNaN(v)) return toast('Enter a value to insert','error');
      arr.unshift(v);
      render({ active:0 });
      Console.log(`INSERT_BEGIN(${v})`, fmtState(arr), 'O(n)', 'O(1)');
      $('#arrVal', controls).value='';
    });
    $('#btnInsEnd', controls).onclick = () => withBusy(async () => {
      const v = parseInt($('#arrVal', controls).value);
      if (isNaN(v)) return toast('Enter a value to insert','error');
      arr.push(v);
      render({ active: arr.length-1, pop: arr.length-1 });
      Console.log(`INSERT_END(${v})`, fmtState(arr), 'O(1)', 'O(1)');
      $('#arrVal', controls).value='';
    });
    $('#btnInsIdx', controls).onclick = () => withBusy(async () => {
      const v = parseInt($('#arrVal', controls).value);
      const i = parseInt($('#arrIdx', controls).value);
      if (isNaN(v) || isNaN(i)) return toast('Enter both value and index','error');
      if (i < 0 || i > arr.length) return toast('Index out of bounds','error');
      arr.splice(i, 0, v);
      render({ active:i });
      Console.log(`INSERT_AT(${i}, ${v})`, fmtState(arr), 'O(n)', 'O(1)');
    });
    $('#btnDelBegin', controls).onclick = () => withBusy(async () => {
      if (!arr.length) return toast('Array is empty','error');
      render({ active:0 }); await sleep(250);
      const removed = arr.shift();
      render();
      Console.log(`DELETE_BEGIN() → ${removed}`, fmtState(arr), 'O(n)', 'O(1)');
    });
    $('#btnDelEnd', controls).onclick = () => withBusy(async () => {
      if (!arr.length) return toast('Array is empty','error');
      render({ active: arr.length-1 }); await sleep(250);
      const removed = arr.pop();
      render();
      Console.log(`DELETE_END() → ${removed}`, fmtState(arr), 'O(1)', 'O(1)');
    });
    $('#btnDelIdx', controls).onclick = () => withBusy(async () => {
      const i = parseInt($('#arrDelIdx', controls).value);
      if (isNaN(i) || i<0 || i>=arr.length) return toast('Invalid index','error');
      render({ active:i }); await sleep(250);
      const removed = arr.splice(i,1)[0];
      render();
      Console.log(`DELETE_AT(${i}) → ${removed}`, fmtState(arr), 'O(n)', 'O(1)');
    });
    $('#btnSearch', controls).onclick = () => withBusy(async () => {
      const v = parseInt($('#arrSearch', controls).value);
      if (isNaN(v)) return toast('Enter a value to search','error');
      for (let i=0;i<arr.length;i++){
        render({ active:i });
        Console.log(`SEARCH(${v}) — checking index ${i}`, fmtState(arr), 'O(n)', 'O(1)');
        await sleep(280);
        if (arr[i] === v){
          render({ found:i });
          Console.log(`SEARCH(${v}) → found at index ${i}`, fmtState(arr), 'O(n)', 'O(1)');
          return;
        }
      }
      render();
      Console.log(`SEARCH(${v}) → not found`, fmtState(arr), 'O(n)', 'O(1)');
      toast(`${v} not found in array`);
    });
    $('#btnUpdate', controls).onclick = () => withBusy(async () => {
      const i = parseInt($('#arrUpdIdx', controls).value);
      const v = parseInt($('#arrUpdVal', controls).value);
      if (isNaN(i) || i<0 || i>=arr.length) return toast('Invalid index','error');
      if (isNaN(v)) return toast('Enter a new value','error');
      arr[i] = v;
      render({ active:i });
      Console.log(`UPDATE(${i}, ${v})`, fmtState(arr), 'O(1)', 'O(1)');
    });
    $('#btnTraverse', controls).onclick = () => withBusy(async () => {
      for (let i=0;i<arr.length;i++){
        render({ active:i });
        Console.log(`TRAVERSE — visiting index ${i} (${arr[i]})`, fmtState(arr), 'O(n)', 'O(1)');
        await sleep(220);
      }
      render();
    });
    $('#btnReverse', controls).onclick = () => withBusy(async () => {
      let l=0, r=arr.length-1;
      while (l<r){
        render({ active:l }); await sleep(150);
        [arr[l],arr[r]] = [arr[r],arr[l]];
        render({ active:l });
        Console.log(`REVERSE — swap index ${l} and ${r}`, fmtState(arr), 'O(n)', 'O(1)');
        await sleep(150);
        l++; r--;
      }
      render();
    });
    $('#btnSort', controls).onclick = () => withBusy(async () => {
      const sorted = [];
      for (let i=0;i<arr.length-1;i++){
        let minIdx = i;
        for (let j=i+1;j<arr.length;j++){
          render({ active:j, found:minIdx, sorted });
          await sleep(120);
          if (arr[j] < arr[minIdx]) minIdx = j;
        }
        [arr[i],arr[minIdx]] = [arr[minIdx],arr[i]];
        sorted.push(i);
        Console.log(`SORT — placed ${arr[i]} at index ${i}`, fmtState(arr), 'O(n²)', 'O(1)');
        render({ sorted });
      }
      sorted.push(arr.length-1);
      render({ sorted });
      Console.log('SORT() complete', fmtState(arr), 'O(n²)', 'O(1)');
    });
    $('#btnClear', controls).onclick = () => withBusy(async () => {
      arr = [];
      render();
      Console.log('CLEAR()', fmtState(arr), 'O(1)', 'O(1)');
    });

    render();
    logOp('Array initialized');
    return () => {};
  }
});

/* ============================================================
   13. LINKED LIST VISUALIZERS
   ============================================================ */
function mountLinkedList(stage, controls, mode){
  // mode: 'singly' | 'doubly' | 'circular'
  let nodes = [10, 20, 30]; // values, order = list order
  let busy = false;

  controls.innerHTML = `
    ${ctrlGroup('Insert', `
      ${ctrlInput('llVal','value','number')}
      <div class="ctrl-row">${ctrlBtn('btnInsHead','Insert Head')}${ctrlBtn('btnInsTail','Insert Tail')}</div>
      <div class="ctrl-row">${ctrlInput('llPos','position','number')}${ctrlBtn('btnInsPos','At Position')}</div>
    `)}
    ${ctrlDivider()}
    ${ctrlGroup('Delete', `
      <div class="ctrl-row">${ctrlBtn('btnDelHead','Delete Head')}${ctrlBtn('btnDelTail','Delete Tail')}</div>
      <div class="ctrl-row">${ctrlInput('llDelPos','position','number')}${ctrlBtn('btnDelPos','At Position')}</div>
    `)}
    ${ctrlDivider()}
    ${ctrlGroup('Query', `
      <div class="ctrl-row">${ctrlInput('llSearch','search value','number')}${ctrlBtn('btnSearch','Search')}</div>
      ${ctrlBtn('btnTraverse', mode==='doubly' ? 'Traverse Forward' : 'Traverse')}
      ${mode==='doubly' ? ctrlBtn('btnTraverseBack','Traverse Backward') : ''}
      ${ctrlBtn('btnCount','Count Nodes')}
    `)}
    ${ctrlDivider()}
    <div class="ctrl-row">${ctrlBtn('btnReverse','Reverse')}${ctrlBtn('btnClear','Clear', {variant:'danger'})}</div>
    ${ctrlHint(mode === 'circular' ? 'Tail links back to head — traversal stops after one full loop.' : 'NULL marks the end of the list.')}
  `;

  function render(highlights = {}){
    if (nodes.length === 0){
      stage.innerHTML = `<div class="stage-empty">// list is empty — try Insert Head</div>`;
      return;
    }
    let html = `<div class="ll-row">`;
    nodes.forEach((v,i) => {
      let cls = 'll-box';
      if (highlights.active === i) cls += ' hl-active';
      if (highlights.found === i) cls += ' hl-found';
      html += `<div class="ll-node">`;
      if (i===0) html += `<span class="ll-head-tag" style="position:relative;top:14px">HEAD</span>`;
      html += `<div class="${cls}">`;
      if (mode === 'doubly' && i > 0) html += `<span class="ll-ptr">•</span>`;
      html += `<span class="ll-data">${v}</span>`;
      if (mode === 'doubly') html += `<span class="ll-ptr">•</span>`;
      html += `</div>`;
      html += `</div>`;
      if (i < nodes.length-1){
        html += mode === 'doubly' ? `<span class="ll-arrow">⇄</span>` : `<span class="ll-arrow">→</span>`;
      }
    });
    if (mode === 'circular'){
      html += `<span class="ll-arrow">↻</span><span class="ll-null">HEAD</span>`;
    } else {
      html += mode==='doubly' ? `<span class="ll-arrow">→</span><span class="ll-null">NULL</span>` : `<span class="ll-arrow">→</span><span class="ll-null">NULL</span>`;
    }
    html += `</div>`;
    stage.innerHTML = html;
  }

  function stateStr(){
    if (!nodes.length) return mode==='circular' ? '(empty circular list)' : 'NULL';
    const body = nodes.join(mode==='doubly' ? ' ⇄ ' : ' → ');
    return mode==='circular' ? `${body} → (head)` : `${body} → NULL`;
  }

  async function withBusy(fn){
    if (busy) return; busy = true;
    $$('.ctrl-btn', controls).forEach(b => b.disabled = true);
    try { await fn(); } finally { busy = false; $$('.ctrl-btn', controls).forEach(b => b.disabled = false); }
  }

  const timeIns = 'O(1)*', timeMid = 'O(n)';

  $('#btnInsHead', controls).onclick = () => withBusy(async () => {
    const v = parseInt($('#llVal', controls).value);
    if (isNaN(v)) return toast('Enter a value','error');
    nodes.unshift(v);
    render({ active:0 });
    Console.log(`INSERT_HEAD(${v})`, stateStr(), 'O(1)', 'O(1)');
    $('#llVal',controls).value='';
  });
  $('#btnInsTail', controls).onclick = () => withBusy(async () => {
    const v = parseInt($('#llVal', controls).value);
    if (isNaN(v)) return toast('Enter a value','error');
    nodes.push(v);
    render({ active: nodes.length-1 });
    Console.log(`INSERT_TAIL(${v})`, stateStr(), mode==='doubly' ? 'O(1)' : 'O(n)', 'O(1)');
    $('#llVal',controls).value='';
  });
  $('#btnInsPos', controls).onclick = () => withBusy(async () => {
    const v = parseInt($('#llVal', controls).value);
    const p = parseInt($('#llPos', controls).value);
    if (isNaN(v) || isNaN(p)) return toast('Enter value and position','error');
    if (p<0 || p>nodes.length) return toast('Position out of bounds','error');
    for (let i=0;i<p;i++){ render({active:i}); await sleep(120); }
    nodes.splice(p,0,v);
    render({ active:p });
    Console.log(`INSERT_AT(${p}, ${v})`, stateStr(), 'O(n)', 'O(1)');
  });
  $('#btnDelHead', controls).onclick = () => withBusy(async () => {
    if (!nodes.length) return toast('List is empty','error');
    render({active:0}); await sleep(220);
    const removed = nodes.shift();
    render();
    Console.log(`DELETE_HEAD() → ${removed}`, stateStr(), 'O(1)', 'O(1)');
  });
  $('#btnDelTail', controls).onclick = () => withBusy(async () => {
    if (!nodes.length) return toast('List is empty','error');
    render({active: nodes.length-1}); await sleep(220);
    const removed = nodes.pop();
    render();
    Console.log(`DELETE_TAIL() → ${removed}`, stateStr(), mode==='doubly' ? 'O(1)' : 'O(n)', 'O(1)');
  });
  $('#btnDelPos', controls).onclick = () => withBusy(async () => {
    const p = parseInt($('#llDelPos', controls).value);
    if (isNaN(p) || p<0 || p>=nodes.length) return toast('Invalid position','error');
    for (let i=0;i<=p;i++){ render({active:i}); await sleep(120); }
    const removed = nodes.splice(p,1)[0];
    render();
    Console.log(`DELETE_AT(${p}) → ${removed}`, stateStr(), 'O(n)', 'O(1)');
  });
  $('#btnSearch', controls).onclick = () => withBusy(async () => {
    const v = parseInt($('#llSearch', controls).value);
    if (isNaN(v)) return toast('Enter a value','error');
    for (let i=0;i<nodes.length;i++){
      render({active:i});
      Console.log(`SEARCH(${v}) — at position ${i}`, stateStr(), 'O(n)', 'O(1)');
      await sleep(260);
      if (nodes[i]===v){ render({found:i}); Console.log(`SEARCH(${v}) → found at position ${i}`, stateStr(),'O(n)','O(1)'); return; }
    }
    render();
    Console.log(`SEARCH(${v}) → not found`, stateStr(), 'O(n)', 'O(1)');
    toast(`${v} not found`);
  });
  $('#btnTraverse', controls).onclick = () => withBusy(async () => {
    for (let i=0;i<nodes.length;i++){
      render({active:i});
      Console.log(`TRAVERSE — node ${i} (${nodes[i]})`, stateStr(), 'O(n)', 'O(1)');
      await sleep(220);
    }
    render();
  });
  if (mode === 'doubly'){
    $('#btnTraverseBack', controls).onclick = () => withBusy(async () => {
      for (let i=nodes.length-1;i>=0;i--){
        render({active:i});
        Console.log(`TRAVERSE_BACK — node ${i} (${nodes[i]})`, stateStr(), 'O(n)', 'O(1)');
        await sleep(220);
      }
      render();
    });
  }
  $('#btnCount', controls).onclick = () => withBusy(async () => {
    Console.log(`COUNT_NODES() → ${nodes.length}`, stateStr(), 'O(n)', 'O(1)');
    toast(`Node count: ${nodes.length}`);
  });
  $('#btnReverse', controls).onclick = () => withBusy(async () => {
    nodes.reverse();
    render();
    Console.log('REVERSE()', stateStr(), 'O(n)', 'O(1)');
  });
  $('#btnClear', controls).onclick = () => withBusy(async () => {
    nodes = [];
    render();
    Console.log('CLEAR()', stateStr(), 'O(1)', 'O(1)');
  });

  render();
  Console.log('List initialized', stateStr(), 'O(1)', 'O(1)');
  return () => {};
}

registerVisualizer('singly', {
  title: 'Singly Linked List', desc: 'Each node points only to the next node. Traversal is one-directional and ends at NULL.',
  complexities: [{label:'Insert Head',val:'O(1)'},{label:'Insert Tail',val:'O(n)'},{label:'Search',val:'O(n)'},{label:'Delete',val:'O(n)'}],
  mount: (s,c) => mountLinkedList(s,c,'singly')
});
registerVisualizer('doubly', {
  title: 'Doubly Linked List', desc: 'Each node holds pointers to both its previous and next node, enabling traversal in either direction.',
  complexities: [{label:'Insert Head/Tail',val:'O(1)'},{label:'Search',val:'O(n)'},{label:'Delete',val:'O(n)'}],
  mount: (s,c) => mountLinkedList(s,c,'doubly')
});
registerVisualizer('circular', {
  title: 'Circular Linked List', desc: 'The tail node points back to the head instead of NULL, forming a continuous loop.',
  complexities: [{label:'Insert Head',val:'O(1)'},{label:'Search',val:'O(n)'},{label:'Delete',val:'O(n)'}],
  mount: (s,c) => mountLinkedList(s,c,'circular')
});

/* ============================================================
   14. STACK VISUALIZER
   ============================================================ */
registerVisualizer('stack', {
  title: 'Stack', desc: 'LIFO — last in, first out. All operations happen at the top.',
  complexities: [{label:'Push',val:'O(1)'},{label:'Pop',val:'O(1)'},{label:'Peek',val:'O(1)'},{label:'Search',val:'O(n)'}],
  mount(stage, controls){
    let stack = [10, 20, 30];
    let busy = false;

    controls.innerHTML = `
      ${ctrlGroup('Push', `${ctrlInput('stkVal','value','number')}${ctrlBtn('btnPush','Push')}`)}
      ${ctrlDivider()}
      ${ctrlGroup('Operations', `
        ${ctrlBtn('btnPop','Pop')}
        ${ctrlBtn('btnPeek','Peek')}
        ${ctrlBtn('btnSize','Size')}
        ${ctrlBtn('btnEmpty','Is Empty?')}
        ${ctrlBtn('btnClear','Clear', {variant:'danger'})}
      `)}
      ${ctrlHint('New elements stack on top — the most recent push is the first to pop.')}
    `;

    function render(highlights = {}){
      if (!stack.length){ stage.innerHTML = `<div class="stage-empty">// stack is empty — try Push</div>`; return; }
      stage.innerHTML = `<div class="stack-col">${stack.map((v,i) => {
        let cls = 'stack-cell';
        if (highlights.active === i) cls += ' hl-active';
        const isTop = i === stack.length-1;
        return `<div class="${cls}">${isTop ? '<div class="stack-top-tag">TOP</div>' : ''}${v}</div>`;
      }).join('')}</div>`;
    }
    async function withBusy(fn){
      if (busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true);
      try{ await fn(); } finally { busy=false; $$('.ctrl-btn',controls).forEach(b=>b.disabled=false); }
    }
    $('#btnPush',controls).onclick = () => withBusy(async () => {
      const v = parseInt($('#stkVal',controls).value);
      if (isNaN(v)) return toast('Enter a value','error');
      stack.push(v);
      render({active: stack.length-1});
      Console.log(`PUSH(${v})`, fmtState(stack), 'O(1)', 'O(1)');
      $('#stkVal',controls).value='';
    });
    $('#btnPop',controls).onclick = () => withBusy(async () => {
      if (!stack.length) return toast('Stack is empty','error');
      render({active: stack.length-1}); await sleep(220);
      const v = stack.pop();
      render();
      Console.log(`POP() → ${v}`, fmtState(stack), 'O(1)', 'O(1)');
    });
    $('#btnPeek',controls).onclick = () => withBusy(async () => {
      if (!stack.length) return toast('Stack is empty','error');
      render({active: stack.length-1});
      Console.log(`PEEK() → ${stack[stack.length-1]}`, fmtState(stack), 'O(1)', 'O(1)');
      toast(`Top value: ${stack[stack.length-1]}`);
    });
    $('#btnSize',controls).onclick = () => withBusy(async () => {
      Console.log(`SIZE() → ${stack.length}`, fmtState(stack), 'O(1)', 'O(1)');
      toast(`Size: ${stack.length}`);
    });
    $('#btnEmpty',controls).onclick = () => withBusy(async () => {
      Console.log(`IS_EMPTY() → ${stack.length===0}`, fmtState(stack), 'O(1)', 'O(1)');
      toast(stack.length===0 ? 'Stack is empty' : 'Stack is not empty');
    });
    $('#btnClear',controls).onclick = () => withBusy(async () => {
      stack = []; render();
      Console.log('CLEAR()', fmtState(stack), 'O(1)', 'O(1)');
    });
    render();
    Console.log('Stack initialized', fmtState(stack), 'O(1)', 'O(1)');
    return () => {};
  }
});

/* ============================================================
   15. SIMPLE QUEUE VISUALIZER
   ============================================================ */
registerVisualizer('simple', {
  title: 'Simple Queue', desc: 'FIFO — first in, first out. Enqueue at the rear, dequeue from the front.',
  complexities: [{label:'Enqueue',val:'O(1)'},{label:'Dequeue',val:'O(1)'},{label:'Peek',val:'O(1)'}],
  mount(stage, controls){
    let q = [10,20,30];
    let busy = false;
    controls.innerHTML = `
      ${ctrlGroup('Enqueue', `${ctrlInput('qVal','value','number')}${ctrlBtn('btnEnq','Enqueue')}`)}
      ${ctrlDivider()}
      ${ctrlGroup('Operations', `
        ${ctrlBtn('btnDeq','Dequeue')}
        ${ctrlBtn('btnFront','Front')}
        ${ctrlBtn('btnRear','Rear')}
        ${ctrlBtn('btnSize','Size')}
        ${ctrlBtn('btnClear','Clear',{variant:'danger'})}
      `)}
      ${ctrlHint('FRONT is the next to leave; REAR is the most recently added.')}
    `;
    function render(h={}){
      if (!q.length){ stage.innerHTML = `<div class="stage-empty">// queue is empty — try Enqueue</div>`; return; }
      stage.innerHTML = `<div class="queue-row">
        <span class="queue-tag"><strong>FRONT</strong>→</span>
        <div class="queue-cells">${q.map((v,i)=>{let cls='arr-cell'; if(h.active===i) cls+=' hl-active'; return `<div class="${cls}">${v}</div>`;}).join('')}</div>
        <span class="queue-tag">←<strong>REAR</strong></span>
      </div>`;
    }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }
    $('#btnEnq',controls).onclick=()=>withBusy(async()=>{
      const v=parseInt($('#qVal',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      q.push(v); render({active:q.length-1});
      Console.log(`ENQUEUE(${v})`, fmtState(q), 'O(1)', 'O(1)'); $('#qVal',controls).value='';
    });
    $('#btnDeq',controls).onclick=()=>withBusy(async()=>{
      if(!q.length) return toast('Queue is empty','error');
      render({active:0}); await sleep(220);
      const v=q.shift(); render();
      Console.log(`DEQUEUE() → ${v}`, fmtState(q), 'O(1)', 'O(1)');
    });
    $('#btnFront',controls).onclick=()=>withBusy(async()=>{
      if(!q.length) return toast('Queue is empty','error');
      render({active:0}); Console.log(`FRONT() → ${q[0]}`, fmtState(q),'O(1)','O(1)'); toast(`Front: ${q[0]}`);
    });
    $('#btnRear',controls).onclick=()=>withBusy(async()=>{
      if(!q.length) return toast('Queue is empty','error');
      render({active:q.length-1}); Console.log(`REAR() → ${q[q.length-1]}`, fmtState(q),'O(1)','O(1)'); toast(`Rear: ${q[q.length-1]}`);
    });
    $('#btnSize',controls).onclick=()=>withBusy(async()=>{ Console.log(`SIZE() → ${q.length}`, fmtState(q),'O(1)','O(1)'); toast(`Size: ${q.length}`); });
    $('#btnClear',controls).onclick=()=>withBusy(async()=>{ q=[]; render(); Console.log('CLEAR()', fmtState(q),'O(1)','O(1)'); });
    render(); Console.log('Queue initialized', fmtState(q),'O(1)','O(1)');
    return () => {};
  }
});

/* ============================================================
   16. CIRCULAR QUEUE VISUALIZER
   ============================================================ */
registerVisualizer('circular_q', {
  title: 'Circular Queue', desc: 'A fixed-capacity queue where the rear wraps back around to index 0 instead of growing unbounded.',
  complexities: [{label:'Enqueue',val:'O(1)'},{label:'Dequeue',val:'O(1)'},{label:'Is Full',val:'O(1)'}],
  mount(stage, controls){
    const CAP = 6;
    let buf = new Array(CAP).fill(null);
    let front = 0, rear = -1, count = 0;
    let busy = false;
    controls.innerHTML = `
      ${ctrlGroup(`Capacity: ${CAP}`, `${ctrlInput('cqVal','value','number')}${ctrlBtn('btnEnq','Enqueue')}`)}
      ${ctrlDivider()}
      ${ctrlGroup('Operations', `
        ${ctrlBtn('btnDeq','Dequeue')}
        ${ctrlBtn('btnFront','Front')}
        ${ctrlBtn('btnRear','Rear')}
        ${ctrlBtn('btnFull','Is Full?')}
        ${ctrlBtn('btnEmpty','Is Empty?')}
        ${ctrlBtn('btnClear','Clear',{variant:'danger'})}
      `)}
      ${ctrlHint('Front and rear pointers wrap modulo capacity once the buffer fills.')}
    `;
    function stateStr(){
      const items=[]; for(let i=0;i<count;i++) items.push(buf[(front+i)%CAP]);
      return JSON.stringify(items) + ` (front=${front}, rear=${rear}, count=${count}/${CAP})`;
    }
    function render(h={}){
      let html = `<div style="display:flex;flex-direction:column;align-items:center;gap:16px">`;
      html += `<div class="arr-row">`;
      for (let i=0;i<CAP;i++){
        let cls='arr-cell';
        if (h.active===i) cls+=' hl-active';
        const filled = buf[i] !== null;
        html += `<div class="${cls}" style="${filled?'':'opacity:.35'}">${filled?buf[i]:'·'}<span class="idx">${i}</span></div>`;
      }
      html += `</div>`;
      html += `<div style="display:flex;gap:18px;font-family:var(--font-mono);font-size:12px;color:var(--text-dim)">
        <span>front = <strong style="color:var(--cyan)">${count?front:'—'}</strong></span>
        <span>rear = <strong style="color:var(--amber)">${count?rear:'—'}</strong></span>
        <span>count = <strong>${count}/${CAP}</strong></span>
      </div></div>`;
      stage.innerHTML = html;
    }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }
    $('#btnEnq',controls).onclick=()=>withBusy(async()=>{
      const v=parseInt($('#cqVal',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      if (count===CAP){ Console.log(`ENQUEUE(${v}) → queue full`, stateStr(),'O(1)','O(1)'); return toast('Queue is full','error'); }
      rear = (rear+1)%CAP; buf[rear]=v; count++;
      render({active:rear});
      Console.log(`ENQUEUE(${v}) at index ${rear}`, stateStr(), 'O(1)', 'O(1)');
      $('#cqVal',controls).value='';
    });
    $('#btnDeq',controls).onclick=()=>withBusy(async()=>{
      if (count===0) return toast('Queue is empty','error');
      render({active:front}); await sleep(220);
      const v = buf[front]; buf[front]=null;
      front=(front+1)%CAP; count--;
      render();
      Console.log(`DEQUEUE() → ${v}`, stateStr(), 'O(1)', 'O(1)');
    });
    $('#btnFront',controls).onclick=()=>withBusy(async()=>{ if(count===0) return toast('Queue is empty','error'); render({active:front}); toast(`Front: ${buf[front]}`); Console.log(`FRONT() → ${buf[front]}`,stateStr(),'O(1)','O(1)'); });
    $('#btnRear',controls).onclick=()=>withBusy(async()=>{ if(count===0) return toast('Queue is empty','error'); render({active:rear}); toast(`Rear: ${buf[rear]}`); Console.log(`REAR() → ${buf[rear]}`,stateStr(),'O(1)','O(1)'); });
    $('#btnFull',controls).onclick=()=>withBusy(async()=>{ Console.log(`IS_FULL() → ${count===CAP}`,stateStr(),'O(1)','O(1)'); toast(count===CAP?'Queue is full':'Queue is not full'); });
    $('#btnEmpty',controls).onclick=()=>withBusy(async()=>{ Console.log(`IS_EMPTY() → ${count===0}`,stateStr(),'O(1)','O(1)'); toast(count===0?'Queue is empty':'Queue is not empty'); });
    $('#btnClear',controls).onclick=()=>withBusy(async()=>{ buf=new Array(CAP).fill(null); front=0; rear=-1; count=0; render(); Console.log('CLEAR()', stateStr(),'O(1)','O(1)'); });
    render(); Console.log('Circular queue initialized', stateStr(),'O(1)','O(1)');
    return () => {};
  }
});

/* ============================================================
   17. PRIORITY QUEUE VISUALIZER
   ============================================================ */
registerVisualizer('priority', {
  title: 'Priority Queue', desc: 'Elements are served by priority rather than arrival order. Lower number = higher priority.',
  complexities: [{label:'Insert',val:'O(n)'},{label:'Delete Max Priority',val:'O(1)'},{label:'Peek',val:'O(1)'}],
  mount(stage, controls){
    let items = [{v:10,p:2},{v:20,p:1},{v:30,p:3}]; // sorted by priority asc
    items.sort((a,b)=>a.p-b.p);
    let busy = false;
    controls.innerHTML = `
      ${ctrlGroup('Insert', `${ctrlInput('pqVal','value','number')}${ctrlInput('pqPri','priority (lower = higher)','number')}${ctrlBtn('btnIns','Insert')}`)}
      ${ctrlDivider()}
      ${ctrlGroup('Operations', `
        ${ctrlBtn('btnDel','Delete Highest Priority')}
        ${ctrlBtn('btnPeek','Peek')}
        <div class="ctrl-row">${ctrlInput('pqSearch','value to search','number')}${ctrlBtn('btnSearch','Search')}</div>
        <div class="ctrl-row">${ctrlInput('pqUpdVal','value','number')}${ctrlInput('pqUpdPri','new priority','number')}</div>
        ${ctrlBtn('btnUpdate','Update Priority')}
        ${ctrlBtn('btnClear','Clear',{variant:'danger'})}
      `)}
      ${ctrlHint('Items are kept sorted by priority — index 0 always serves next.')}
    `;
    function stateStr(){ return JSON.stringify(items.map(i=>`${i.v}(p${i.p})`)); }
    function render(h={}){
      if (!items.length){ stage.innerHTML=`<div class="stage-empty">// priority queue is empty</div>`; return; }
      stage.innerHTML = `<div class="arr-row">${items.map((it,i)=>{
        let cls='arr-cell'; if(h.active===i) cls+=' hl-active'; if(h.found===i) cls+=' hl-found';
        return `<div class="${cls}" style="width:auto;min-width:64px;padding:0 8px;flex-direction:column;height:auto;padding-top:10px;padding-bottom:10px">
          <span>${it.v}</span><span style="font-size:10px;color:var(--text-faint);font-weight:400">priority ${it.p}</span></div>`;
      }).join('')}</div>`;
    }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }
    $('#btnIns',controls).onclick=()=>withBusy(async()=>{
      const v=parseInt($('#pqVal',controls).value), p=parseInt($('#pqPri',controls).value);
      if(isNaN(v)||isNaN(p)) return toast('Enter value and priority','error');
      let idx = items.findIndex(it=>it.p>p);
      if (idx===-1) idx = items.length;
      items.splice(idx,0,{v,p});
      render({active:idx});
      Console.log(`INSERT(${v}, priority=${p})`, stateStr(), 'O(n)', 'O(1)');
      $('#pqVal',controls).value=''; $('#pqPri',controls).value='';
    });
    $('#btnDel',controls).onclick=()=>withBusy(async()=>{
      if(!items.length) return toast('Queue is empty','error');
      render({active:0}); await sleep(220);
      const removed = items.shift();
      render();
      Console.log(`DELETE_HIGHEST() → ${removed.v} (priority ${removed.p})`, stateStr(), 'O(1)', 'O(1)');
    });
    $('#btnPeek',controls).onclick=()=>withBusy(async()=>{
      if(!items.length) return toast('Queue is empty','error');
      render({active:0}); toast(`Next: ${items[0].v} (priority ${items[0].p})`);
      Console.log(`PEEK() → ${items[0].v}`, stateStr(), 'O(1)', 'O(1)');
    });
    $('#btnSearch',controls).onclick=()=>withBusy(async()=>{
      const v=parseInt($('#pqSearch',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      for(let i=0;i<items.length;i++){
        render({active:i}); await sleep(200);
        if(items[i].v===v){ render({found:i}); Console.log(`SEARCH(${v}) → found, priority ${items[i].p}`, stateStr(),'O(n)','O(1)'); return; }
      }
      render(); toast(`${v} not found`); Console.log(`SEARCH(${v}) → not found`, stateStr(),'O(n)','O(1)');
    });
    $('#btnUpdate',controls).onclick=()=>withBusy(async()=>{
      const v=parseInt($('#pqUpdVal',controls).value), np=parseInt($('#pqUpdPri',controls).value);
      if(isNaN(v)||isNaN(np)) return toast('Enter value and new priority','error');
      const idx = items.findIndex(it=>it.v===v);
      if (idx===-1) return toast('Value not found','error');
      items.splice(idx,1);
      let newIdx = items.findIndex(it=>it.p>np); if(newIdx===-1) newIdx=items.length;
      items.splice(newIdx,0,{v,p:np});
      render({active:newIdx});
      Console.log(`UPDATE_PRIORITY(${v} → ${np})`, stateStr(), 'O(n)', 'O(1)');
    });
    $('#btnClear',controls).onclick=()=>withBusy(async()=>{ items=[]; render(); Console.log('CLEAR()', stateStr(),'O(1)','O(1)'); });
    render(); Console.log('Priority queue initialized', stateStr(), 'O(1)', 'O(1)');
    return () => {};
  }
});

/* ============================================================
   18. DEQUE VISUALIZER
   ============================================================ */
registerVisualizer('deque', {
  title: 'Deque', desc: 'Double-ended queue — insertion and deletion are O(1) from both the front and the rear.',
  complexities: [{label:'Insert Front/Rear',val:'O(1)'},{label:'Delete Front/Rear',val:'O(1)'},{label:'Peek',val:'O(1)'}],
  mount(stage, controls){
    let dq = [10,20,30];
    let busy = false;
    controls.innerHTML = `
      ${ctrlGroup('Insert', `${ctrlInput('dqVal','value','number')}<div class="ctrl-row">${ctrlBtn('btnInsFront','Insert Front')}${ctrlBtn('btnInsRear','Insert Rear')}</div>`)}
      ${ctrlDivider()}
      ${ctrlGroup('Operations', `
        <div class="ctrl-row">${ctrlBtn('btnDelFront','Delete Front')}${ctrlBtn('btnDelRear','Delete Rear')}</div>
        <div class="ctrl-row">${ctrlBtn('btnPeekFront','Peek Front')}${ctrlBtn('btnPeekRear','Peek Rear')}</div>
        ${ctrlBtn('btnClear','Clear',{variant:'danger'})}
      `)}
      ${ctrlHint('Both ends behave like the open end of a stack.')}
    `;
    function render(h={}){
      if (!dq.length){ stage.innerHTML=`<div class="stage-empty">// deque is empty</div>`; return; }
      stage.innerHTML = `<div class="queue-row">
        <span class="queue-tag"><strong>FRONT</strong>⇄</span>
        <div class="queue-cells">${dq.map((v,i)=>{let cls='arr-cell'; if(h.active===i) cls+=' hl-active'; return `<div class="${cls}">${v}</div>`;}).join('')}</div>
        <span class="queue-tag">⇄<strong>REAR</strong></span>
      </div>`;
    }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }
    $('#btnInsFront',controls).onclick=()=>withBusy(async()=>{
      const v=parseInt($('#dqVal',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      dq.unshift(v); render({active:0}); Console.log(`INSERT_FRONT(${v})`, fmtState(dq),'O(1)','O(1)'); $('#dqVal',controls).value='';
    });
    $('#btnInsRear',controls).onclick=()=>withBusy(async()=>{
      const v=parseInt($('#dqVal',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      dq.push(v); render({active:dq.length-1}); Console.log(`INSERT_REAR(${v})`, fmtState(dq),'O(1)','O(1)'); $('#dqVal',controls).value='';
    });
    $('#btnDelFront',controls).onclick=()=>withBusy(async()=>{
      if(!dq.length) return toast('Deque is empty','error');
      render({active:0}); await sleep(220); const v=dq.shift(); render();
      Console.log(`DELETE_FRONT() → ${v}`, fmtState(dq),'O(1)','O(1)');
    });
    $('#btnDelRear',controls).onclick=()=>withBusy(async()=>{
      if(!dq.length) return toast('Deque is empty','error');
      render({active:dq.length-1}); await sleep(220); const v=dq.pop(); render();
      Console.log(`DELETE_REAR() → ${v}`, fmtState(dq),'O(1)','O(1)');
    });
    $('#btnPeekFront',controls).onclick=()=>withBusy(async()=>{ if(!dq.length) return toast('Deque is empty','error'); render({active:0}); toast(`Front: ${dq[0]}`); Console.log(`PEEK_FRONT() → ${dq[0]}`,fmtState(dq),'O(1)','O(1)'); });
    $('#btnPeekRear',controls).onclick=()=>withBusy(async()=>{ if(!dq.length) return toast('Deque is empty','error'); render({active:dq.length-1}); toast(`Rear: ${dq[dq.length-1]}`); Console.log(`PEEK_REAR() → ${dq[dq.length-1]}`,fmtState(dq),'O(1)','O(1)'); });
    $('#btnClear',controls).onclick=()=>withBusy(async()=>{ dq=[]; render(); Console.log('CLEAR()', fmtState(dq),'O(1)','O(1)'); });
    render(); Console.log('Deque initialized', fmtState(dq),'O(1)','O(1)');
    return () => {};
  }
});

/* ============================================================
   19. HASH TABLE VISUALIZER
   ============================================================ */
registerVisualizer('hashtable', {
  title: 'Hash Table', desc: 'Key-value storage using a hash function to pick a bucket. Collisions are handled by chaining or probing.',
  complexities: [{label:'Insert (avg)',val:'O(1)'},{label:'Search (avg)',val:'O(1)'},{label:'Worst case',val:'O(n)'}],
  mount(stage, controls){
    const SIZE = 7;
    let mode = 'chaining'; // or 'probing'
    let buckets = Array.from({length:SIZE}, () => []); // chaining: array of {k,v}; probing: buckets[i] is {k,v} or null held in buckets[i][0]

    function hash(key){
      let h = 0;
      String(key).split('').forEach(ch => h = (h * 31 + ch.charCodeAt(0)) % SIZE);
      return ((h % SIZE) + SIZE) % SIZE;
    }

    let busy = false;
    controls.innerHTML = `
      ${ctrlGroup('Collision Handling', `
        <div class="ctrl-row">${ctrlBtn('btnChain','Chaining',{variant:'primary'})}${ctrlBtn('btnProbe','Linear Probing')}</div>
      `)}
      ${ctrlDivider()}
      ${ctrlGroup('Insert', `${ctrlInput('htKey','key','text')}${ctrlInput('htVal','value','text')}${ctrlBtn('btnIns','Insert')}`)}
      ${ctrlDivider()}
      ${ctrlGroup('Operations', `
        <div class="ctrl-row">${ctrlInput('htSearchKey','key to search','text')}${ctrlBtn('btnSearch','Search')}</div>
        <div class="ctrl-row">${ctrlInput('htUpdKey','key','text')}${ctrlInput('htUpdVal','new value','text')}</div>
        ${ctrlBtn('btnUpdate','Update')}
        <div class="ctrl-row">${ctrlInput('htDelKey','key to delete','text')}${ctrlBtn('btnDel','Delete')}</div>
        ${ctrlBtn('btnTraverse','Traverse')}
        ${ctrlBtn('btnClear','Clear',{variant:'danger'})}
      `)}
      ${ctrlHint(`Table size: ${SIZE}. hash(key) = sum of char codes mod ${SIZE}.`)}
    `;
    $('#btnChain',controls).classList.add('primary');

    function stateStr(){
      if (mode==='chaining'){
        return JSON.stringify(buckets.map((b,i)=> b.length? `${i}:[${b.map(e=>`${e.k}=${e.v}`).join(',')}]` : null).filter(Boolean));
      }
      return JSON.stringify(buckets.map((b,i)=> b[0] ? `${i}:${b[0].k}=${b[0].v}` : null).filter(Boolean));
    }

    function render(h={}){
      let html = `<div class="hash-grid">`;
      for (let i=0;i<SIZE;i++){
        const slot = buckets[i];
        html += `<div class="hash-bucket"><span class="hash-idx">${i}</span><div class="hash-slots">`;
        if (mode==='chaining'){
          slot.forEach((e,j)=>{
            const cls = h.active && h.active[0]===i && h.active[1]===j ? 'hash-entry hl-active' : 'hash-entry';
            html += `<div class="${cls}">${e.k}: ${e.v}</div>`;
          });
        } else {
          if (slot[0]){
            const cls = h.active===i ? 'hash-entry hl-active' : 'hash-entry';
            html += `<div class="${cls}">${slot[0].k}: ${slot[0].v}</div>`;
          }
        }
        html += `</div></div>`;
      }
      html += `</div>`;
      stage.innerHTML = html;
    }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }

    $('#btnChain',controls).onclick = () => { if(busy) return; mode='chaining'; buckets=Array.from({length:SIZE},()=>[]); $('#btnChain',controls).classList.add('primary'); $('#btnProbe',controls).classList.remove('primary'); render(); Console.log('MODE → Separate Chaining', stateStr(),'O(1)','O(1)'); };
    $('#btnProbe',controls).onclick = () => { if(busy) return; mode='probing'; buckets=Array.from({length:SIZE},()=>[]); $('#btnProbe',controls).classList.add('primary'); $('#btnChain',controls).classList.remove('primary'); render(); Console.log('MODE → Linear Probing', stateStr(),'O(1)','O(1)'); };

    $('#btnIns',controls).onclick = () => withBusy(async () => {
      const k = $('#htKey',controls).value.trim(), v = $('#htVal',controls).value.trim();
      if (!k || !v) return toast('Enter both key and value','error');
      const idx = hash(k);
      Console.log(`HASH("${k}") → bucket ${idx}`, stateStr(), 'O(1)', 'O(1)');
      if (mode==='chaining'){
        const existing = buckets[idx].find(e=>e.k===k);
        if (existing) existing.v = v; else buckets[idx].push({k,v});
        render({active:[idx, buckets[idx].length-1]});
        Console.log(`INSERT("${k}", "${v}") → chained at bucket ${idx}`, stateStr(), 'O(1) avg', 'O(1)');
      } else {
        let i = idx, probes=0;
        while (buckets[i][0] && buckets[i][0].k !== k && probes < SIZE){ i=(i+1)%SIZE; probes++; }
        if (probes>=SIZE) { toast('Table full','error'); return; }
        buckets[i][0] = {k,v};
        render({active:i});
        Console.log(`INSERT("${k}", "${v}") → probed to bucket ${i} (${probes} probes)`, stateStr(), 'O(1) avg', 'O(1)');
      }
      $('#htKey',controls).value=''; $('#htVal',controls).value='';
    });
    $('#btnSearch',controls).onclick = () => withBusy(async () => {
      const k = $('#htSearchKey',controls).value.trim(); if(!k) return toast('Enter a key','error');
      const idx = hash(k);
      if (mode==='chaining'){
        const j = buckets[idx].findIndex(e=>e.k===k);
        render({active: j>=0 ? [idx,j] : null});
        Console.log(`SEARCH("${k}") → bucket ${idx}: ${j>=0 ? 'found ('+buckets[idx][j].v+')' : 'not found'}`, stateStr(), 'O(1) avg', 'O(1)');
        toast(j>=0 ? `Found: ${buckets[idx][j].v}` : 'Key not found');
      } else {
        let i=idx, probes=0, found=false;
        while (buckets[i][0] && probes<SIZE){ if (buckets[i][0].k===k){ found=true; break; } i=(i+1)%SIZE; probes++; }
        render({active: found ? i : null});
        Console.log(`SEARCH("${k}") → ${found ? 'found at bucket '+i : 'not found'}`, stateStr(), 'O(1) avg', 'O(1)');
        toast(found ? `Found: ${buckets[i][0].v}` : 'Key not found');
      }
    });
    $('#btnUpdate',controls).onclick = () => withBusy(async () => {
      const k = $('#htUpdKey',controls).value.trim(), v = $('#htUpdVal',controls).value.trim();
      if (!k || !v) return toast('Enter key and new value','error');
      const idx = hash(k);
      if (mode==='chaining'){
        const e = buckets[idx].find(e=>e.k===k);
        if (!e) return toast('Key not found','error');
        e.v = v; render({active:[idx, buckets[idx].indexOf(e)]});
      } else {
        let i=idx, probes=0, found=false;
        while (buckets[i][0] && probes<SIZE){ if (buckets[i][0].k===k){ found=true; break; } i=(i+1)%SIZE; probes++; }
        if (!found) return toast('Key not found','error');
        buckets[i][0].v = v; render({active:i});
      }
      Console.log(`UPDATE("${k}", "${v}")`, stateStr(), 'O(1) avg', 'O(1)');
    });
    $('#btnDel',controls).onclick = () => withBusy(async () => {
      const k = $('#htDelKey',controls).value.trim(); if(!k) return toast('Enter a key','error');
      const idx = hash(k);
      if (mode==='chaining'){
        const j = buckets[idx].findIndex(e=>e.k===k);
        if (j===-1) return toast('Key not found','error');
        buckets[idx].splice(j,1); render();
      } else {
        let i=idx, probes=0, found=false;
        while (buckets[i][0] && probes<SIZE){ if (buckets[i][0].k===k){ found=true; break; } i=(i+1)%SIZE; probes++; }
        if (!found) return toast('Key not found','error');
        buckets[i][0]=null; render();
      }
      Console.log(`DELETE("${k}")`, stateStr(), 'O(1) avg', 'O(1)');
    });
    $('#btnTraverse',controls).onclick = () => withBusy(async () => {
      for (let i=0;i<SIZE;i++){
        if (mode==='chaining'){
          for (let j=0;j<buckets[i].length;j++){ render({active:[i,j]}); Console.log(`TRAVERSE — bucket ${i}: ${buckets[i][j].k}=${buckets[i][j].v}`, stateStr(),'O(n)','O(1)'); await sleep(280); }
        } else if (buckets[i][0]){ render({active:i}); Console.log(`TRAVERSE — bucket ${i}: ${buckets[i][0].k}=${buckets[i][0].v}`, stateStr(),'O(n)','O(1)'); await sleep(280); }
      }
      render();
    });
    $('#btnClear',controls).onclick = () => withBusy(async () => { buckets=Array.from({length:SIZE},()=>[]); render(); Console.log('CLEAR()', stateStr(),'O(1)','O(1)'); });

    render();
    Console.log('Hash table initialized (separate chaining)', stateStr(), 'O(1)', 'O(1)');
    return () => {};
  }
});

/* ============================================================
   20. SHARED TREE RENDERING HELPER (SVG)
   ============================================================ */
// Generic binary tree node: { val, left, right, id }
let __nodeIdCounter = 1;
function makeTreeNode(val){ return { val, left:null, right:null, id: __nodeIdCounter++ }; }

function computeTreeLayout(root){
  // returns { nodes:[{id,val,x,y}], edges:[{x1,y1,x2,y2,id}], width, height }
  if (!root) return { nodes:[], edges:[], width:300, height:160 };
  const levelGap = 70, minGap = 44;
  const nodes = [];
  let leafCounter = 0;
  function assignX(node, depth){
    if (!node) return;
    assignX(node.left, depth+1);
    node._x = leafCounter * minGap; leafCounter++;
    node._y = depth * levelGap + 36;
    nodes.push(node);
    assignX(node.right, depth+1);
  }
  assignX(root, 0);
  const edges = [];
  (function collectEdges(node){
    if (!node) return;
    if (node.left){ edges.push({x1:node._x,y1:node._y,x2:node.left._x,y2:node.left._y, parentId:node.id, childId:node.left.id}); collectEdges(node.left); }
    if (node.right){ edges.push({x1:node._x,y1:node._y,x2:node.right._x,y2:node.right._y, parentId:node.id, childId:node.right.id}); collectEdges(node.right); }
  })(root);
  const maxX = Math.max(...nodes.map(n=>n._x), 0);
  const maxY = Math.max(...nodes.map(n=>n._y), 0);
  return { nodes: nodes.map(n=>({id:n.id, val:n.val, x:n._x+30, y:n._y})), edges: edges.map(e=>({...e, x1:e.x1+30,x2:e.x2+30})), width: maxX+60, height: maxY+50 };
}

function renderTreeSVG(stage, root, highlights = {}){
  if (!root){ stage.innerHTML = `<div class="stage-empty">// tree is empty — try Insert</div>`; return; }
  const layout = computeTreeLayout(root);
  const r = 20;
  let svg = `<svg class="tree-svg" viewBox="0 0 ${Math.max(layout.width,200)} ${layout.height}" xmlns="http://www.w3.org/2000/svg">`;
  layout.edges.forEach(e => {
    const hl = highlights.edgePairs && highlights.edgePairs.some(p => p[0]===e.parentId && p[1]===e.childId);
    svg += `<line class="tree-link ${hl?'hl':''}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>`;
  });
  layout.nodes.forEach(n => {
    let cls = 'tree-node-circle';
    if (highlights.active === n.id) cls += ' hl-active';
    if (highlights.found === n.id) cls += ' hl-found';
    if (highlights.visited && highlights.visited.includes(n.id)) cls += ' hl-visited';
    svg += `<circle class="${cls}" cx="${n.x}" cy="${n.y}" r="${r}"/><text class="tree-node-text" x="${n.x}" y="${n.y}">${n.val}</text>`;
  });
  svg += `</svg>`;
  stage.innerHTML = svg;
}

function treeCountNodes(node){ return node ? 1+treeCountNodes(node.left)+treeCountNodes(node.right) : 0; }
function treeHeight(node){ return node ? 1+Math.max(treeHeight(node.left), treeHeight(node.right)) : 0; }
function treeCountLeaves(node){ if(!node) return 0; if(!node.left && !node.right) return 1; return treeCountLeaves(node.left)+treeCountLeaves(node.right); }
function treeToArray(node){ if(!node) return []; return [...treeToArray(node.left), node.val, ...treeToArray(node.right)]; }

/* ============================================================
   21. BINARY TREE VISUALIZER (level-order insert, no ordering rule)
   ============================================================ */
registerVisualizer('binarytree', {
  title: 'Binary Tree', desc: 'Each node has up to two children. New nodes fill the first open spot, level by level — no ordering rule.',
  complexities: [{label:'Insert',val:'O(n)'},{label:'Search',val:'O(n)'},{label:'Traverse',val:'O(n)'}],
  mount(stage, controls){
    let root = null;
    let busy = false;
    controls.innerHTML = `
      ${ctrlGroup('Insert', `${ctrlInput('btVal','value','number')}${ctrlBtn('btnIns','Insert (level-order)')}`)}
      ${ctrlDivider()}
      ${ctrlGroup('Query', `
        <div class="ctrl-row">${ctrlInput('btSearch','value','number')}${ctrlBtn('btnSearch','Search')}</div>
        ${ctrlBtn('btnDelete','Delete (level-order)')}
        ${ctrlBtn('btnCount','Count Nodes')}
        ${ctrlBtn('btnHeight','Height')}
        ${ctrlBtn('btnLeaves','Leaf Nodes')}
      `)}
      ${ctrlDivider()}
      ${ctrlGroup('Traversals', `
        <div class="ctrl-row">${ctrlBtn('btnInorder','Inorder')}${ctrlBtn('btnPreorder','Preorder')}</div>
        <div class="ctrl-row">${ctrlBtn('btnPostorder','Postorder')}${ctrlBtn('btnLevelorder','Level-order')}</div>
      `)}
      ${ctrlBtn('btnClear','Clear',{variant:'danger'})}
      ${ctrlHint('Insert fills nodes left-to-right, level by level (like a complete tree).')}
    `;
    function stateStr(){ return root ? `Inorder: [${treeToArray(root).join(', ')}]` : 'empty'; }
    function render(h){ renderTreeSVG(stage, root, h); }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }

    function levelOrderNodes(){
      const out=[]; if(!root) return out;
      const q=[root]; while(q.length){ const n=q.shift(); out.push(n); if(n.left) q.push(n.left); if(n.right) q.push(n.right); }
      return out;
    }

    $('#btnIns',controls).onclick = () => withBusy(async () => {
      const v = parseInt($('#btVal',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      const newNode = makeTreeNode(v);
      if (!root){ root = newNode; render({active:newNode.id}); Console.log(`INSERT(${v}) → root`, stateStr(),'O(1)','O(1)'); return; }
      const q=[root];
      while(q.length){
        const n = q.shift();
        render({active:n.id}); await sleep(220);
        if (!n.left){ n.left=newNode; render({active:newNode.id}); Console.log(`INSERT(${v}) → left child of ${n.val}`, stateStr(),'O(n)','O(1)'); return; }
        q.push(n.left);
        if (!n.right){ n.right=newNode; render({active:newNode.id}); Console.log(`INSERT(${v}) → right child of ${n.val}`, stateStr(),'O(n)','O(1)'); return; }
        q.push(n.right);
      }
    });
    $('#btnSearch',controls).onclick = () => withBusy(async () => {
      const v=parseInt($('#btSearch',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      const q=[root]; const visited=[];
      while(q.length){
        const n=q.shift(); if(!n) continue;
        render({active:n.id, visited:[...visited]}); await sleep(240);
        visited.push(n.id);
        if(n.val===v){ render({found:n.id, visited}); Console.log(`SEARCH(${v}) → found`, stateStr(),'O(n)','O(1)'); return; }
        if(n.left) q.push(n.left); if(n.right) q.push(n.right);
      }
      render(); toast(`${v} not found`); Console.log(`SEARCH(${v}) → not found`, stateStr(),'O(n)','O(1)');
    });
    $('#btnDelete',controls).onclick = () => withBusy(async () => {
      const nodes = levelOrderNodes();
      if (!nodes.length) return toast('Tree is empty','error');
      const deepest = nodes[nodes.length-1];
      const deletedVal = deepest.val;
      if (nodes.length===1){ root=null; render(); Console.log(`DELETE() → removed last node ${deletedVal}`, stateStr(),'O(n)','O(1)'); return; }
      // find parent of deepest and remove link; replace root-ish first node? Simplify: replace deepest's value into first node with empty slot
      const q=[root]; let target=null;
      outer: while(q.length){ const n=q.shift(); if(n.left){ if(n.left===deepest){target={parent:n,side:'left'}; break outer;} q.push(n.left);} if(n.right){ if(n.right===deepest){target={parent:n,side:'right'}; break outer;} q.push(n.right);} }
      render({active:deepest.id}); await sleep(250);
      if (target) target.parent[target.side] = null;
      render();
      Console.log(`DELETE() → removed deepest node ${deletedVal}`, stateStr(),'O(n)','O(1)');
    });
    $('#btnCount',controls).onclick = () => withBusy(async () => { const c=treeCountNodes(root); toast(`Node count: ${c}`); Console.log(`COUNT_NODES() → ${c}`, stateStr(),'O(n)','O(1)'); });
    $('#btnHeight',controls).onclick = () => withBusy(async () => { const h=treeHeight(root); toast(`Height: ${h}`); Console.log(`HEIGHT() → ${h}`, stateStr(),'O(n)','O(1)'); });
    $('#btnLeaves',controls).onclick = () => withBusy(async () => { const l=treeCountLeaves(root); toast(`Leaf nodes: ${l}`); Console.log(`LEAF_NODES() → ${l}`, stateStr(),'O(n)','O(1)'); });

    async function traverseAnimated(order){
      if (!root) return toast('Tree is empty','error');
      const visited=[]; const seq=[];
      function inorder(n){ if(!n) return; inorder(n.left); seq.push(n); inorder(n.right); }
      function preorder(n){ if(!n) return; seq.push(n); preorder(n.left); preorder(n.right); }
      function postorder(n){ if(!n) return; postorder(n.left); postorder(n.right); seq.push(n); }
      if (order==='in') inorder(root); else if (order==='pre') preorder(root); else if (order==='post') postorder(root);
      else { const q=[root]; while(q.length){ const n=q.shift(); seq.push(n); if(n.left)q.push(n.left); if(n.right)q.push(n.right);} }
      for (const n of seq){ render({active:n.id, visited:[...visited]}); visited.push(n.id); await sleep(280); }
      render({visited});
      Console.log(`${order.toUpperCase()}ORDER → [${seq.map(n=>n.val).join(', ')}]`, stateStr(), 'O(n)', 'O(n)');
    }
    $('#btnInorder',controls).onclick = () => withBusy(()=>traverseAnimated('in'));
    $('#btnPreorder',controls).onclick = () => withBusy(()=>traverseAnimated('pre'));
    $('#btnPostorder',controls).onclick = () => withBusy(()=>traverseAnimated('post'));
    $('#btnLevelorder',controls).onclick = () => withBusy(()=>traverseAnimated('level'));
    $('#btnClear',controls).onclick = () => withBusy(async () => { root=null; render(); Console.log('CLEAR()', stateStr(),'O(1)','O(1)'); });

    render();
    Console.log('Binary tree initialized', stateStr(), 'O(1)', 'O(1)');
    return () => {};
  }
});

/* ============================================================
   22. BINARY SEARCH TREE VISUALIZER
   ============================================================ */
registerVisualizer('bst', {
  title: 'Binary Search Tree', desc: 'Left subtree holds smaller values, right subtree holds larger ones — giving O(log n) search on a balanced tree.',
  complexities: [{label:'Insert (avg)',val:'O(log n)'},{label:'Search (avg)',val:'O(log n)'},{label:'Worst case',val:'O(n)'}],
  mount(stage, controls){
    let root = null;
    let busy = false;
    controls.innerHTML = `
      ${ctrlGroup('Insert', `${ctrlInput('bstVal','value','number')}${ctrlBtn('btnIns','Insert')}`)}
      ${ctrlDivider()}
      ${ctrlGroup('Query', `
        <div class="ctrl-row">${ctrlInput('bstSearch','value','number')}${ctrlBtn('btnSearch','Search')}</div>
        ${ctrlBtn('btnDelete','Delete')}
        ${ctrlBtn('btnMin','Min')}
        ${ctrlBtn('btnMax','Max')}
        ${ctrlBtn('btnHeight','Height')}
      `)}
      ${ctrlDivider()}
      ${ctrlGroup('Traversals', `
        <div class="ctrl-row">${ctrlBtn('btnInorder','Inorder')}${ctrlBtn('btnPreorder','Preorder')}</div>
        ${ctrlBtn('btnPostorder','Postorder')}
      `)}
      ${ctrlBtn('btnClear','Clear',{variant:'danger'})}
      ${ctrlHint('Inorder traversal of a BST always yields values in sorted order.')}
    `;
    function stateStr(){ return root ? `Inorder: [${treeToArray(root).join(', ')}]` : 'empty'; }
    function render(h){ renderTreeSVG(stage, root, h); }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }

    $('#btnIns',controls).onclick = () => withBusy(async () => {
      const v = parseInt($('#bstVal',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      const newNode = makeTreeNode(v);
      if (!root){ root=newNode; render({active:newNode.id}); Console.log(`INSERT(${v}) → root`, stateStr(),'O(log n)','O(1)'); return; }
      let cur = root;
      while (true){
        render({active:cur.id}); await sleep(240);
        if (v === cur.val){ toast('Value already exists'); return; }
        if (v < cur.val){ if (!cur.left){ cur.left=newNode; break;} cur=cur.left; }
        else { if (!cur.right){ cur.right=newNode; break;} cur=cur.right; }
      }
      render({active:newNode.id});
      Console.log(`INSERT(${v})`, stateStr(),'O(log n) avg','O(1)');
    });
    async function findPath(v){
      const path=[]; let cur=root;
      while (cur){ path.push(cur); render({active:cur.id, visited:path.slice(0,-1).map(n=>n.id)}); await sleep(240); if(v===cur.val) return {found:cur, path}; cur = v<cur.val ? cur.left : cur.right; }
      return {found:null, path};
    }
    $('#btnSearch',controls).onclick = () => withBusy(async () => {
      const v=parseInt($('#bstSearch',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      const {found, path} = await findPath(v);
      if (found){ render({found:found.id, visited:path.slice(0,-1).map(n=>n.id)}); Console.log(`SEARCH(${v}) → found`, stateStr(),'O(log n) avg','O(1)'); }
      else { render(); toast(`${v} not found`); Console.log(`SEARCH(${v}) → not found`, stateStr(),'O(log n) avg','O(1)'); }
    });
    $('#btnDelete',controls).onclick = () => withBusy(async () => {
      const v=parseInt($('#bstSearch',controls).value); if(isNaN(v)) return toast('Enter value in the search field','error');
      function deleteNode(node, val){
        if (!node) return null;
        if (val < node.val) node.left = deleteNode(node.left, val);
        else if (val > node.val) node.right = deleteNode(node.right, val);
        else {
          if (!node.left) return node.right;
          if (!node.right) return node.left;
          let succ = node.right; while (succ.left) succ = succ.left;
          node.val = succ.val;
          node.right = deleteNode(node.right, succ.val);
        }
        return node;
      }
      const {found} = await findPath(v);
      if (!found) { toast('Value not found','error'); render(); return; }
      root = deleteNode(root, v);
      render();
      Console.log(`DELETE(${v})`, stateStr(),'O(log n) avg','O(1)');
    });
    $('#btnMin',controls).onclick = () => withBusy(async () => {
      if (!root) return toast('Tree is empty','error');
      let cur=root; while(cur.left){ render({active:cur.id}); await sleep(220); cur=cur.left; }
      render({found:cur.id}); toast(`Min: ${cur.val}`); Console.log(`MIN() → ${cur.val}`, stateStr(),'O(log n) avg','O(1)');
    });
    $('#btnMax',controls).onclick = () => withBusy(async () => {
      if (!root) return toast('Tree is empty','error');
      let cur=root; while(cur.right){ render({active:cur.id}); await sleep(220); cur=cur.right; }
      render({found:cur.id}); toast(`Max: ${cur.val}`); Console.log(`MAX() → ${cur.val}`, stateStr(),'O(log n) avg','O(1)');
    });
    $('#btnHeight',controls).onclick = () => withBusy(async () => { const h=treeHeight(root); toast(`Height: ${h}`); Console.log(`HEIGHT() → ${h}`, stateStr(),'O(n)','O(1)'); });

    async function traverseAnimated(order){
      if (!root) return toast('Tree is empty','error');
      const visited=[]; const seq=[];
      function inorder(n){ if(!n) return; inorder(n.left); seq.push(n); inorder(n.right); }
      function preorder(n){ if(!n) return; seq.push(n); preorder(n.left); preorder(n.right); }
      function postorder(n){ if(!n) return; postorder(n.left); postorder(n.right); seq.push(n); }
      if (order==='in') inorder(root); else if (order==='pre') preorder(root); else postorder(root);
      for (const n of seq){ render({active:n.id, visited:[...visited]}); visited.push(n.id); await sleep(280); }
      render({visited});
      Console.log(`${order.toUpperCase()}ORDER → [${seq.map(n=>n.val).join(', ')}]`, stateStr(), 'O(n)', 'O(n)');
    }
    $('#btnInorder',controls).onclick = () => withBusy(()=>traverseAnimated('in'));
    $('#btnPreorder',controls).onclick = () => withBusy(()=>traverseAnimated('pre'));
    $('#btnPostorder',controls).onclick = () => withBusy(()=>traverseAnimated('post'));
    $('#btnClear',controls).onclick = () => withBusy(async () => { root=null; render(); Console.log('CLEAR()', stateStr(),'O(1)','O(1)'); });

    render();
    Console.log('BST initialized', stateStr(), 'O(1)', 'O(1)');
    return () => {};
  }
});

/* ============================================================
   23. AVL TREE VISUALIZER (self-balancing, with rotation log)
   ============================================================ */
registerVisualizer('avl', {
  title: 'AVL Tree', desc: 'A self-balancing BST. After every insert or delete, it rotates nodes to keep the height difference between subtrees at most 1.',
  complexities: [{label:'Insert',val:'O(log n)'},{label:'Search',val:'O(log n)'},{label:'Delete',val:'O(log n)'}],
  mount(stage, controls){
    let root = null;
    let busy = false;
    controls.innerHTML = `
      ${ctrlGroup('Insert', `${ctrlInput('avlVal','value','number')}${ctrlBtn('btnIns','Insert')}`)}
      ${ctrlDivider()}
      ${ctrlGroup('Query', `
        <div class="ctrl-row">${ctrlInput('avlSearch','value','number')}${ctrlBtn('btnSearch','Search')}</div>
        ${ctrlBtn('btnDelete','Delete')}
        ${ctrlBtn('btnHeight','Height')}
      `)}
      ${ctrlBtn('btnClear','Clear',{variant:'danger'})}
      ${ctrlHint('Watch the console — every rotation (LL / RR / LR / RL) is logged as it happens.')}
    `;
    function h(n){ return n ? n.h : 0; }
    function update(n){ n.h = 1 + Math.max(h(n.left), h(n.right)); }
    function balance(n){ return n ? h(n.left)-h(n.right) : 0; }
    function rotateRight(y){ const x=y.left; y.left=x.right; x.right=y; update(y); update(x); return x; }
    function rotateLeft(x){ const y=x.right; x.right=y.left; y.left=x; update(x); update(y); return y; }

    function stateStr(){ return root ? `Inorder: [${treeToArray(root).join(', ')}]` : 'empty'; }
    function render(hl){ renderTreeSVG(stage, root, hl); }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }

    function insertBST(node, val){
      if (!node){ const n = makeTreeNode(val); n.h=1; return n; }
      if (val < node.val) node.left = insertBST(node.left, val);
      else if (val > node.val) node.right = insertBST(node.right, val);
      else return node;
      update(node);
      const bf = balance(node);
      if (bf > 1 && val < node.left.val){ Console.log(`ROTATION: LL at node ${node.val}`, stateStr(), 'O(log n)', 'O(1)'); return rotateRight(node); }
      if (bf < -1 && val > node.right.val){ Console.log(`ROTATION: RR at node ${node.val}`, stateStr(), 'O(log n)', 'O(1)'); return rotateLeft(node); }
      if (bf > 1 && val > node.left.val){ Console.log(`ROTATION: LR at node ${node.val}`, stateStr(), 'O(log n)', 'O(1)'); node.left = rotateLeft(node.left); return rotateRight(node); }
      if (bf < -1 && val < node.right.val){ Console.log(`ROTATION: RL at node ${node.val}`, stateStr(), 'O(log n)', 'O(1)'); node.right = rotateRight(node.right); return rotateLeft(node); }
      return node;
    }
    function deleteBST(node, val){
      if (!node) return null;
      if (val < node.val) node.left = deleteBST(node.left, val);
      else if (val > node.val) node.right = deleteBST(node.right, val);
      else {
        if (!node.left) return node.right;
        if (!node.right) return node.left;
        let succ = node.right; while (succ.left) succ = succ.left;
        node.val = succ.val;
        node.right = deleteBST(node.right, succ.val);
      }
      update(node);
      const bf = balance(node);
      if (bf > 1 && balance(node.left) >= 0){ Console.log(`ROTATION: LL at node ${node.val}`, stateStr(), 'O(log n)', 'O(1)'); return rotateRight(node); }
      if (bf > 1 && balance(node.left) < 0){ Console.log(`ROTATION: LR at node ${node.val}`, stateStr(), 'O(log n)', 'O(1)'); node.left = rotateLeft(node.left); return rotateRight(node); }
      if (bf < -1 && balance(node.right) <= 0){ Console.log(`ROTATION: RR at node ${node.val}`, stateStr(), 'O(log n)', 'O(1)'); return rotateLeft(node); }
      if (bf < -1 && balance(node.right) > 0){ Console.log(`ROTATION: RL at node ${node.val}`, stateStr(), 'O(log n)', 'O(1)'); node.right = rotateRight(node.right); return rotateLeft(node); }
      return node;
    }

    $('#btnIns',controls).onclick = () => withBusy(async () => {
      const v = parseInt($('#avlVal',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      root = insertBST(root, v);
      render();
      Console.log(`INSERT(${v})`, stateStr(), 'O(log n)', 'O(1)');
      $('#avlVal',controls).value='';
    });
    $('#btnSearch',controls).onclick = () => withBusy(async () => {
      const v=parseInt($('#avlSearch',controls).value); if(isNaN(v)) return toast('Enter a value','error');
      let cur=root; const visited=[];
      while (cur){ render({active:cur.id, visited:[...visited]}); await sleep(240); visited.push(cur.id); if(v===cur.val){ render({found:cur.id,visited}); Console.log(`SEARCH(${v}) → found`, stateStr(),'O(log n)','O(1)'); return;} cur = v<cur.val ? cur.left : cur.right; }
      render(); toast(`${v} not found`); Console.log(`SEARCH(${v}) → not found`, stateStr(),'O(log n)','O(1)');
    });
    $('#btnDelete',controls).onclick = () => withBusy(async () => {
      const v=parseInt($('#avlSearch',controls).value); if(isNaN(v)) return toast('Enter value in search field','error');
      root = deleteBST(root, v);
      render();
      Console.log(`DELETE(${v})`, stateStr(),'O(log n)','O(1)');
    });
    $('#btnHeight',controls).onclick = () => withBusy(async () => { toast(`Height: ${h(root)}`); Console.log(`HEIGHT() → ${h(root)}`, stateStr(),'O(1)','O(1)'); });
    $('#btnClear',controls).onclick = () => withBusy(async () => { root=null; render(); Console.log('CLEAR()', stateStr(),'O(1)','O(1)'); });

    render();
    Console.log('AVL tree initialized', stateStr(), 'O(1)', 'O(1)');
    return () => {};
  }
});

/* ============================================================
   24. HEAP VISUALIZER (Min / Max, array-backed, rendered as tree)
   ============================================================ */
function mountHeap(stage, controls, isMin){
  let heap = isMin ? [5,9,8,15,12] : [15,9,12,5,8];
  let busy = false;
  const cmp = isMin ? (a,b)=>a<b : (a,b)=>a>b;
  const opName = isMin ? 'MIN' : 'MAX';

  controls.innerHTML = `
    ${ctrlGroup('Insert', `${ctrlInput('hpVal','value','number')}${ctrlBtn('btnIns','Insert')}`)}
    ${ctrlDivider()}
    ${ctrlGroup('Operations', `
      ${ctrlBtn('btnExtract', `Extract ${opName}`)}
      ${ctrlBtn('btnDeleteRoot','Delete Root')}
      ${ctrlBtn('btnHeapify','Heapify Array')}
      ${ctrlBtn('btnBuild','Build Heap (from input)')}
      ${ctrlInput('hpBuild','e.g. 7,3,9,1,5','text')}
      ${ctrlBtn('btnClear','Clear',{variant:'danger'})}
    `)}
    ${ctrlHint(`Parent of index i is ⌊(i-1)/2⌋. Children are 2i+1 and 2i+2. ${isMin?'Smallest':'Largest'} value sits at the root.`)}
  `;

  function arrayToHeapTree(){
    if (!heap.length) return null;
    const nodes = heap.map(v => makeTreeNode(v));
    for (let i=0;i<nodes.length;i++){
      const l=2*i+1, r=2*i+2;
      if (l<nodes.length) nodes[i].left=nodes[l];
      if (r<nodes.length) nodes[i].right=nodes[r];
    }
    return nodes[0];
  }
  function indexToNodeId(idMap, i){ return idMap[i]; }
  function render(highlightIdx = {}){
    const root = arrayToHeapTree();
    // build idx->id map by re-walking same construction order
    const idMap = [];
    (function walk(){ let i=0; const stack=[]; })();
    // simplest: since arrayToHeapTree assigns ids in array order, idMap[i] = i-th created node's id
    // re-derive: recreate mapping directly
    const map = heap.map((_,i)=>null);
    let counter = 0;
    function assignIds(node, i){ if(!node) return; map[i] = node.id; assignIds(node.left, 2*i+1); assignIds(node.right, 2*i+2); }
    if (root) assignIds(root, 0);
    const hl = {};
    if (highlightIdx.active !== undefined && highlightIdx.active !== null) hl.active = map[highlightIdx.active];
    if (highlightIdx.found !== undefined && highlightIdx.found !== null) hl.found = map[highlightIdx.found];
    if (highlightIdx.compare !== undefined && highlightIdx.compare !== null) hl.visited = [map[highlightIdx.compare]];
    renderTreeSVG(stage, root, hl);
  }
  function stateStr(){ return fmtState(heap); }
  async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }

  async function bubbleUp(i){
    while (i>0){
      const p = Math.floor((i-1)/2);
      render({active:i, compare:p}); await sleep(260);
      if (cmp(heap[i], heap[p])){
        [heap[i],heap[p]]=[heap[p],heap[i]];
        Console.log(`SWAP index ${i} and ${p}`, stateStr(), 'O(log n)', 'O(1)');
        i = p;
      } else break;
    }
    render({active:i});
  }
  async function bubbleDown(i){
    const n = heap.length;
    while (true){
      let target = i, l=2*i+1, r=2*i+2;
      render({active:i, compare:l<n?l:undefined}); await sleep(220);
      if (l<n && cmp(heap[l], heap[target])) target=l;
      if (r<n && cmp(heap[r], heap[target])) target=r;
      if (target===i) break;
      [heap[i],heap[target]]=[heap[target],heap[i]];
      Console.log(`SWAP index ${i} and ${target}`, stateStr(), 'O(log n)', 'O(1)');
      i = target;
    }
    render({active:i});
  }

  $('#btnIns',controls).onclick = () => withBusy(async () => {
    const v = parseInt($('#hpVal',controls).value); if(isNaN(v)) return toast('Enter a value','error');
    heap.push(v);
    render({active: heap.length-1});
    Console.log(`INSERT(${v}) at index ${heap.length-1}`, stateStr(), 'O(log n)', 'O(1)');
    await sleep(200);
    await bubbleUp(heap.length-1);
    Console.log(`INSERT(${v}) settled`, stateStr(), 'O(log n)', 'O(1)');
    $('#hpVal',controls).value='';
  });
  $('#btnExtract',controls).onclick = () => withBusy(async () => {
    if (!heap.length) return toast('Heap is empty','error');
    render({active:0}); await sleep(220);
    const top = heap[0];
    const last = heap.pop();
    if (heap.length){ heap[0]=last; render({active:0}); await sleep(200); await bubbleDown(0); }
    else render();
    Console.log(`EXTRACT_${opName}() → ${top}`, stateStr(), 'O(log n)', 'O(1)');
    toast(`Extracted ${opName.toLowerCase()}: ${top}`);
  });
  $('#btnDeleteRoot',controls).onclick = () => $('#btnExtract',controls).onclick();
  $('#btnHeapify',controls).onclick = () => withBusy(async () => {
    for (let i=Math.floor(heap.length/2)-1; i>=0; i--){ await bubbleDown(i); }
    Console.log('HEAPIFY() complete', stateStr(), 'O(n)', 'O(1)');
  });
  $('#btnBuild',controls).onclick = () => withBusy(async () => {
    const raw = $('#hpBuild',controls).value.trim();
    if (!raw) return toast('Enter comma-separated numbers','error');
    const nums = raw.split(',').map(s=>parseInt(s.trim())).filter(n=>!isNaN(n));
    if (!nums.length) return toast('No valid numbers found','error');
    heap = nums;
    render();
    Console.log(`BUILD_HEAP([${nums.join(',')}])`, stateStr(), 'O(n)', 'O(1)');
    await sleep(200);
    for (let i=Math.floor(heap.length/2)-1; i>=0; i--){ await bubbleDown(i); }
    Console.log('BUILD_HEAP() complete', stateStr(), 'O(n)', 'O(1)');
  });
  $('#btnClear',controls).onclick = () => withBusy(async () => { heap=[]; render(); Console.log('CLEAR()', stateStr(),'O(1)','O(1)'); });

  render();
  Console.log(`${isMin?'Min':'Max'} heap initialized`, stateStr(), 'O(1)', 'O(1)');
  return () => {};
}

registerVisualizer('minheap', {
  title: 'Min Heap', desc: 'A complete binary tree where every parent is smaller than or equal to its children. The minimum is always at the root.',
  complexities: [{label:'Insert',val:'O(log n)'},{label:'Extract Min',val:'O(log n)'},{label:'Build Heap',val:'O(n)'}],
  mount: (s,c) => mountHeap(s,c,true)
});
registerVisualizer('maxheap', {
  title: 'Max Heap', desc: 'A complete binary tree where every parent is larger than or equal to its children. The maximum is always at the root.',
  complexities: [{label:'Insert',val:'O(log n)'},{label:'Extract Max',val:'O(log n)'},{label:'Build Heap',val:'O(n)'}],
  mount: (s,c) => mountHeap(s,c,false)
});

/* ============================================================
   25. TRIE VISUALIZER
   ============================================================ */
registerVisualizer('trie', {
  title: 'Trie', desc: 'A tree of characters. Each path from the root spells a prefix; nodes marked "end" complete a word.',
  complexities: [{label:'Insert',val:'O(L)'},{label:'Search',val:'O(L)'},{label:'Prefix Search',val:'O(L)'}],
  mount(stage, controls){
    let __id = 1;
    function makeNode(){ return { id: __id++, children:{}, isEnd:false }; }
    let root = makeNode();
    let words = [];
    let busy = false;

    controls.innerHTML = `
      ${ctrlGroup('Insert', `${ctrlInput('trWord','word','text')}${ctrlBtn('btnIns','Insert Word')}`)}
      ${ctrlDivider()}
      ${ctrlGroup('Query', `
        <div class="ctrl-row">${ctrlInput('trSearch','word','text')}${ctrlBtn('btnSearch','Search Word')}</div>
        <div class="ctrl-row">${ctrlInput('trPrefix','prefix','text')}${ctrlBtn('btnPrefix','Prefix Search')}</div>
        ${ctrlBtn('btnAutocomplete','Auto-complete')}
        <div class="ctrl-row">${ctrlInput('trDelete','word','text')}${ctrlBtn('btnDelete','Delete Word')}</div>
      `)}
      ${ctrlBtn('btnClear','Clear',{variant:'danger'})}
      ${ctrlHint('Stored words: ' + '<span id="trWordList">(none)</span>')}
    `;

    function updateWordList(){
      const el = $('#trWordList', controls);
      if (el) el.textContent = words.length ? words.join(', ') : '(none)';
    }

    function buildLayoutTree(node, char){
      // Convert trie -> generic binary-tree-like multiway tree for custom SVG rendering
      return { node, char };
    }

    function computeTrieLayout(){
      const positions = [];
      const edges = [];
      let leafX = 0;
      const levelGap = 64;
      function visit(node, char, depth, parentPos){
        const keys = Object.keys(node.children).sort();
        let myX;
        if (keys.length === 0){
          myX = leafX; leafX += 1;
        } else {
          const childXs = [];
          keys.forEach(k => {
            const before = leafX;
            const pos = visit(node.children[k], k, depth+1, null);
            childXs.push(pos.x);
          });
          myX = (Math.min(...childXs) + Math.max(...childXs)) / 2;
        }
        const pos = { x: myX*70+40, y: depth*70+36, node, char };
        positions.push(pos);
        if (parentPos) edges.push({ x1:parentPos.x, y1:parentPos.y, x2:pos.x, y2:pos.y });
        return pos;
      }
      const rootPos = visit(root, '•', 0, null);
      // fix edges: need parent positions properly linked — redo with explicit parent passing
      positions.length = 0; edges.length = 0; leafX = 0;
      function visit2(node, char, depth, parent){
        const keys = Object.keys(node.children).sort();
        let myX;
        const myPosObj = { node, char, depth };
        if (keys.length === 0){ myX = leafX; leafX += 1; }
        else {
          const childPositions = keys.map(k => visit2(node.children[k], k, depth+1, myPosObj));
          myX = (Math.min(...childPositions.map(p=>p.x)) + Math.max(...childPositions.map(p=>p.x))) / 2;
        }
        myPosObj.x = myX*64+40; myPosObj.y = depth*64+36;
        positions.push(myPosObj);
        if (parent) edges.push({x1:parent.x, y1:parent.y, x2:myPosObj.x, y2:myPosObj.y});
        return myPosObj;
      }
      visit2(root, '•', 0, null);
      return { positions, edges };
    }

    function render(highlightPath = []){
      const { positions, edges } = computeTrieLayout();
      if (positions.length <= 1 && !root.isEnd && Object.keys(root.children).length===0){
        stage.innerHTML = `<div class="stage-empty">// trie is empty — try Insert Word</div>`;
        return;
      }
      const maxX = Math.max(...positions.map(p=>p.x), 100);
      const maxY = Math.max(...positions.map(p=>p.y), 100);
      let svg = `<svg class="trie-svg" viewBox="0 0 ${maxX+50} ${maxY+50}" xmlns="http://www.w3.org/2000/svg">`;
      edges.forEach(e => {
        svg += `<line class="tree-link" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>`;
      });
      positions.forEach(p => {
        let cls = 'tree-node-circle';
        if (highlightPath.includes(p.node.id)) cls += ' hl-active';
        if (p.node.isEnd) cls += ' hl-found';
        svg += `<circle class="${cls}" cx="${p.x}" cy="${p.y}" r="18"/><text class="tree-node-text" x="${p.x}" y="${p.y}">${p.char}</text>`;
      });
      svg += `</svg>`;
      stage.innerHTML = svg;
    }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }

    $('#btnIns',controls).onclick = () => withBusy(async () => {
      const w = $('#trWord',controls).value.trim().toLowerCase(); if (!w) return toast('Enter a word','error');
      let cur = root; const path=[cur.id];
      for (const ch of w){
        if (!cur.children[ch]) cur.children[ch] = makeNode();
        cur = cur.children[ch]; path.push(cur.id);
        render(path); await sleep(180);
      }
      cur.isEnd = true;
      if (!words.includes(w)) words.push(w);
      updateWordList();
      render(path);
      Console.log(`INSERT_WORD("${w}")`, fmtState(words), 'O(L)', 'O(L)');
      $('#trWord',controls).value='';
    });
    $('#btnSearch',controls).onclick = () => withBusy(async () => {
      const w = $('#trSearch',controls).value.trim().toLowerCase(); if (!w) return toast('Enter a word','error');
      let cur = root; const path=[cur.id];
      for (const ch of w){
        if (!cur.children[ch]){ render(path); toast(`"${w}" not found`); Console.log(`SEARCH_WORD("${w}") → not found`, fmtState(words),'O(L)','O(1)'); return; }
        cur = cur.children[ch]; path.push(cur.id);
        render(path); await sleep(200);
      }
      const found = cur.isEnd;
      toast(found ? `"${w}" found` : `"${w}" is a prefix, not a full word`);
      Console.log(`SEARCH_WORD("${w}") → ${found?'found':'prefix only'}`, fmtState(words), 'O(L)', 'O(1)');
    });
    $('#btnPrefix',controls).onclick = () => withBusy(async () => {
      const w = $('#trPrefix',controls).value.trim().toLowerCase(); if (!w) return toast('Enter a prefix','error');
      let cur = root; const path=[cur.id];
      for (const ch of w){
        if (!cur.children[ch]){ render(path); toast(`No words with prefix "${w}"`); Console.log(`PREFIX_SEARCH("${w}") → none`, fmtState(words),'O(L)','O(1)'); return; }
        cur = cur.children[ch]; path.push(cur.id);
        render(path); await sleep(200);
      }
      toast(`Prefix "${w}" exists in the trie`);
      Console.log(`PREFIX_SEARCH("${w}") → exists`, fmtState(words), 'O(L)', 'O(1)');
    });
    $('#btnAutocomplete',controls).onclick = () => withBusy(async () => {
      const w = $('#trPrefix',controls).value.trim().toLowerCase(); if (!w) return toast('Enter a prefix','error');
      let cur = root;
      for (const ch of w){ if (!cur.children[ch]){ toast('No matches'); return; } cur = cur.children[ch]; }
      const results = [];
      function dfs(node, prefix){ if (node.isEnd) results.push(prefix); Object.keys(node.children).sort().forEach(ch => dfs(node.children[ch], prefix+ch)); }
      dfs(cur, w);
      Console.log(`AUTOCOMPLETE("${w}") → [${results.join(', ')}]`, fmtState(words), 'O(L+K)', 'O(K)');
      toast(results.length ? `Matches: ${results.join(', ')}` : 'No matches');
    });
    $('#btnDelete',controls).onclick = () => withBusy(async () => {
      const w = $('#trDelete',controls).value.trim().toLowerCase(); if (!w) return toast('Enter a word','error');
      let cur = root;
      for (const ch of w){ if (!cur.children[ch]){ toast('Word not found','error'); return; } cur = cur.children[ch]; }
      if (!cur.isEnd){ toast('Word not found','error'); return; }
      cur.isEnd = false;
      words = words.filter(x=>x!==w);
      updateWordList();
      render();
      Console.log(`DELETE_WORD("${w}")`, fmtState(words), 'O(L)', 'O(1)');
    });
    $('#btnClear',controls).onclick = () => withBusy(async () => { root=makeNode(); words=[]; updateWordList(); render(); Console.log('CLEAR()', fmtState(words),'O(1)','O(1)'); });

    render();
    updateWordList();
    Console.log('Trie initialized', fmtState(words), 'O(1)', 'O(1)');
    return () => {};
  }
});

/* ============================================================
   26. GRAPH VISUALIZER
   ============================================================ */
registerVisualizer('graph', {
  title: 'Graph', desc: 'Vertices connected by edges. Drag nodes to rearrange; run BFS or DFS from any starting vertex.',
  complexities: [{label:'Add Vertex',val:'O(1)'},{label:'Add Edge',val:'O(1)'},{label:'BFS / DFS',val:'O(V+E)'}],
  mount(stage, controls){
    let nodes = [
      { id:'A', x:140, y:80 }, { id:'B', x:340, y:80 }, { id:'C', x:540, y:80 },
      { id:'D', x:140, y:260 }, { id:'E', x:340, y:260 }, { id:'F', x:540, y:260 },
    ];
    let edges = [ ['A','B'], ['B','C'], ['A','D'], ['B','E'], ['C','F'], ['D','E'], ['E','F'] ];
    let busy = false;
    let nextLetter = 'G';

    controls.innerHTML = `
      ${ctrlGroup('Vertices', `
        <div class="ctrl-row">${ctrlBtn('btnAddVertex','Add Vertex')}${ctrlInput('gvRemove','label e.g. A','text')}</div>
        ${ctrlBtn('btnRemoveVertex','Remove Vertex')}
      `)}
      ${ctrlDivider()}
      ${ctrlGroup('Edges', `
        <div class="ctrl-row">${ctrlInput('geFrom','from','text')}${ctrlInput('geTo','to','text')}</div>
        <div class="ctrl-row">${ctrlBtn('btnAddEdge','Add Edge')}${ctrlBtn('btnRemoveEdge','Remove Edge')}</div>
      `)}
      ${ctrlDivider()}
      ${ctrlGroup('Traversal', `
        ${ctrlInput('gStart','start vertex e.g. A','text')}
        <div class="ctrl-row">${ctrlBtn('btnBFS','Run BFS')}${ctrlBtn('btnDFS','Run DFS')}</div>
      `)}
      ${ctrlBtn('btnClear','Clear All',{variant:'danger'})}
      ${ctrlHint('Drag any vertex to reposition the graph. Vertex labels are case-insensitive.')}
    `;

    function neighbors(id){
      const out = [];
      edges.forEach(([a,b]) => { if (a===id) out.push(b); else if (b===id) out.push(a); });
      return out;
    }
    function stateStr(){ return `V=[${nodes.map(n=>n.id).join(',')}] E=[${edges.map(e=>e.join('-')).join(', ')}]`; }

    let dragging = null;
    function render(h = {}){
      let svg = `<svg class="graph-svg" viewBox="0 0 700 340" xmlns="http://www.w3.org/2000/svg">`;
      edges.forEach(([a,b]) => {
        const na = nodes.find(n=>n.id===a), nb = nodes.find(n=>n.id===b);
        if (!na || !nb) return;
        const hl = h.edge && ((h.edge[0]===a&&h.edge[1]===b)||(h.edge[0]===b&&h.edge[1]===a));
        svg += `<line class="graph-edge ${hl?'hl':''}" x1="${na.x}" y1="${na.y}" x2="${nb.x}" y2="${nb.y}"/>`;
      });
      nodes.forEach(n => {
        let cls = 'graph-node';
        if (h.active === n.id) cls += ' hl-active';
        else if (h.visited && h.visited.includes(n.id)) cls += ' hl-visited';
        else if (h.queued && h.queued.includes(n.id)) cls += ' hl-queued';
        svg += `<circle class="${cls}" data-id="${n.id}" cx="${n.x}" cy="${n.y}" r="22"/><text class="graph-label" x="${n.x}" y="${n.y}">${n.id}</text>`;
      });
      svg += `</svg>`;
      stage.innerHTML = svg;

      const svgEl = stage.querySelector('svg');
      svgEl.addEventListener('pointerdown', (e) => {
        const circle = e.target.closest('.graph-node'); if (!circle) return;
        dragging = circle.dataset.id;
        svgEl.setPointerCapture(e.pointerId);
      });
      svgEl.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const rect = svgEl.getBoundingClientRect();
        const scaleX = 700/rect.width, scaleY = 340/rect.height;
        const x = (e.clientX-rect.left)*scaleX, y = (e.clientY-rect.top)*scaleY;
        const n = nodes.find(n=>n.id===dragging);
        if (n){ n.x = Math.max(24,Math.min(676,x)); n.y = Math.max(24,Math.min(316,y)); render(h); }
      });
      svgEl.addEventListener('pointerup', () => { dragging = null; });
      svgEl.addEventListener('pointerleave', () => { dragging = null; });
    }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }

    $('#btnAddVertex',controls).onclick = () => withBusy(async () => {
      const id = nextLetter; nextLetter = String.fromCharCode(nextLetter.charCodeAt(0)+1);
      nodes.push({ id, x: 80+Math.random()*540, y: 60+Math.random()*220 });
      render({active:id});
      Console.log(`ADD_VERTEX(${id})`, stateStr(), 'O(1)', 'O(1)');
    });
    $('#btnRemoveVertex',controls).onclick = () => withBusy(async () => {
      const id = $('#gvRemove',controls).value.trim().toUpperCase(); if (!id) return toast('Enter a vertex label','error');
      if (!nodes.find(n=>n.id===id)) return toast('Vertex not found','error');
      nodes = nodes.filter(n=>n.id!==id);
      edges = edges.filter(([a,b]) => a!==id && b!==id);
      render();
      Console.log(`REMOVE_VERTEX(${id})`, stateStr(), 'O(V+E)', 'O(1)');
    });
    $('#btnAddEdge',controls).onclick = () => withBusy(async () => {
      const a = $('#geFrom',controls).value.trim().toUpperCase(), b = $('#geTo',controls).value.trim().toUpperCase();
      if (!a||!b) return toast('Enter both vertices','error');
      if (!nodes.find(n=>n.id===a) || !nodes.find(n=>n.id===b)) return toast('Both vertices must exist','error');
      if (edges.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a))) return toast('Edge already exists','error');
      edges.push([a,b]);
      render({edge:[a,b]});
      Console.log(`ADD_EDGE(${a}, ${b})`, stateStr(), 'O(1)', 'O(1)');
    });
    $('#btnRemoveEdge',controls).onclick = () => withBusy(async () => {
      const a = $('#geFrom',controls).value.trim().toUpperCase(), b = $('#geTo',controls).value.trim().toUpperCase();
      const before = edges.length;
      edges = edges.filter(([x,y])=>!((x===a&&y===b)||(x===b&&y===a)));
      if (edges.length===before) return toast('Edge not found','error');
      render();
      Console.log(`REMOVE_EDGE(${a}, ${b})`, stateStr(), 'O(E)', 'O(1)');
    });
    $('#btnBFS',controls).onclick = () => withBusy(async () => {
      const start = $('#gStart',controls).value.trim().toUpperCase(); if (!nodes.find(n=>n.id===start)) return toast('Enter a valid start vertex','error');
      const visited = []; const queue = [start]; const seen = new Set([start]);
      const order = [];
      while (queue.length){
        const cur = queue.shift();
        render({active:cur, visited:[...visited], queued:[...queue]});
        Console.log(`BFS — visiting ${cur}`, `queue=[${queue.join(',')}] visited=[${visited.join(',')}]`, 'O(V+E)', 'O(V)');
        await sleep(380);
        visited.push(cur); order.push(cur);
        neighbors(cur).sort().forEach(nb => { if (!seen.has(nb)){ seen.add(nb); queue.push(nb); } });
      }
      render({visited});
      Console.log(`BFS(${start}) → order: [${order.join(', ')}]`, stateStr(), 'O(V+E)', 'O(V)');
    });
    $('#btnDFS',controls).onclick = () => withBusy(async () => {
      const start = $('#gStart',controls).value.trim().toUpperCase(); if (!nodes.find(n=>n.id===start)) return toast('Enter a valid start vertex','error');
      const visited = []; const order = [];
      async function dfs(cur){
        visited.push(cur); order.push(cur);
        render({active:cur, visited:[...visited]});
        Console.log(`DFS — visiting ${cur}`, `visited=[${visited.join(',')}]`, 'O(V+E)', 'O(V)');
        await sleep(380);
        for (const nb of neighbors(cur).sort()){ if (!visited.includes(nb)) await dfs(nb); }
      }
      await dfs(start);
      render({visited});
      Console.log(`DFS(${start}) → order: [${order.join(', ')}]`, stateStr(), 'O(V+E)', 'O(V)');
    });
    $('#btnClear',controls).onclick = () => withBusy(async () => { nodes=[]; edges=[]; nextLetter='A'; render(); Console.log('CLEAR()', stateStr(),'O(1)','O(1)'); });

    render();
    Console.log('Graph initialized', stateStr(), 'O(1)', 'O(1)');
    return () => {};
  }
});

/* ============================================================
   27. SORTING ALGORITHMS — shared engine
   ============================================================ */
function mountSorting(stage, controls, algoKey, algoLabel, generator){
  let arr = [];
  let busy = false;
  let paused = false;
  let speed = 280; // ms per step, lower = faster
  let stopRequested = false;

  function randomArray(n=12){ return Array.from({length:n}, () => Math.floor(Math.random()*90)+10); }
  arr = randomArray();

  controls.innerHTML = `
    ${ctrlGroup('Array', `
      <div class="ctrl-row">${ctrlBtn('btnGenerate','Generate Array')}${ctrlBtn('btnReset','Reset')}</div>
    `)}
    ${ctrlDivider()}
    ${ctrlGroup('Playback', `
      <div class="ctrl-row">${ctrlBtn('btnStart','Start',{variant:'primary'})}${ctrlBtn('btnPause','Pause')}</div>
      ${ctrlBtn('btnResume','Resume')}
    `)}
    ${ctrlDivider()}
    ${ctrlGroup('Speed', `
      <div class="ctrl-slider-row"><span style="font-family:var(--font-mono);font-size:11px;color:var(--text-faint)">Fast</span><input type="range" id="speedSlider" min="20" max="600" value="280" step="20"><span style="font-family:var(--font-mono);font-size:11px;color:var(--text-faint)">Slow</span></div>
    `)}
    ${ctrlHint(`Algorithm: ${algoLabel}. Amber = active comparison, violet = comparing pair, green = settled into final position.`)}
  `;

  function render(state = {}){
    const max = Math.max(...arr, 1);
    stage.innerHTML = `<div class="bars-row">${arr.map((v,i) => {
      let cls = 'bar';
      if (state.active && state.active.includes(i)) cls += ' hl-active';
      else if (state.compare && state.compare.includes(i)) cls += ' hl-compare';
      if (state.sorted && state.sorted.includes(i)) cls += ' hl-sorted';
      const h = (v/max)*100;
      return `<div class="${cls}" style="height:${h}%"><span class="bar-label">${v}</span></div>`;
    }).join('')}</div>`;
  }

  async function waitIfPaused(){
    while (paused){ await sleep(80); if (stopRequested) return; }
  }
  async function step(ms){
    await sleep(speed);
    await waitIfPaused();
  }

  async function withBusy(fn){
    if (busy) return; busy = true;
    $('#btnGenerate',controls).disabled = true; $('#btnStart',controls).disabled = true;
    try { await fn(); } finally {
      busy = false;
      $('#btnGenerate',controls).disabled = false; $('#btnStart',controls).disabled = false;
    }
  }

  $('#speedSlider',controls).addEventListener('input', (e) => { speed = parseInt(e.target.value); });
  $('#btnGenerate',controls).onclick = () => { if (busy) return; arr = randomArray(); render(); Console.log('GENERATE_ARRAY()', fmtState(arr), '—', '—'); };
  $('#btnReset',controls).onclick = () => { stopRequested = true; paused = false; setTimeout(()=>{ stopRequested=false; busy=false; render(); Console.log('RESET()', fmtState(arr), '—', '—'); }, 50); };
  $('#btnPause',controls).onclick = () => { paused = true; Console.log('PAUSE()', fmtState(arr), '—', '—'); };
  $('#btnResume',controls).onclick = () => { paused = false; Console.log('RESUME()', fmtState(arr), '—', '—'); };
  $('#btnStart',controls).onclick = () => withBusy(async () => {
    stopRequested = false; paused = false;
    Console.log(`${algoKey.toUpperCase()}_SORT() started`, fmtState(arr), null, null);
    await generator(arr, render, step, () => stopRequested, (op, time, space) => Console.log(op, fmtState(arr), time, space));
    if (!stopRequested){
      render({ sorted: arr.map((_,i)=>i) });
      Console.log(`${algoKey.toUpperCase()}_SORT() complete`, fmtState(arr), null, null);
    }
  });

  render();
  Console.log('Array generated', fmtState(arr), '—', '—');
  return () => { stopRequested = true; };
}

// --- Algorithm generators ---
async function bubbleSortGen(arr, render, step, stopped, log){
  const n = arr.length; const sorted = [];
  for (let i=0;i<n-1 && !stopped();i++){
    let swapped = false;
    for (let j=0;j<n-1-i && !stopped();j++){
      render({ compare:[j,j+1], sorted });
      log(`COMPARE index ${j} (${arr[j]}) and ${j+1} (${arr[j+1]})`, 'O(n²)', 'O(1)');
      await step();
      if (arr[j] > arr[j+1]){
        [arr[j],arr[j+1]] = [arr[j+1],arr[j]];
        render({ active:[j,j+1], sorted });
        log(`SWAP index ${j} and ${j+1}`, 'O(n²)', 'O(1)');
        swapped = true;
        await step();
      }
    }
    sorted.unshift(n-1-i);
    if (!swapped) break;
  }
  for (let i=0;i<n;i++) if (!sorted.includes(i)) sorted.push(i);
}
async function selectionSortGen(arr, render, step, stopped, log){
  const n = arr.length; const sorted = [];
  for (let i=0;i<n-1 && !stopped();i++){
    let minIdx = i;
    for (let j=i+1;j<n && !stopped();j++){
      render({ compare:[j], active:[minIdx], sorted });
      log(`COMPARE index ${j} (${arr[j]}) vs current min index ${minIdx} (${arr[minIdx]})`, 'O(n²)', 'O(1)');
      await step();
      if (arr[j] < arr[minIdx]) minIdx = j;
    }
    if (minIdx !== i){
      [arr[i],arr[minIdx]] = [arr[minIdx],arr[i]];
      log(`SWAP index ${i} and ${minIdx}`, 'O(n²)', 'O(1)');
    }
    sorted.push(i);
    render({ sorted });
    await step();
  }
  sorted.push(n-1);
}
async function insertionSortGen(arr, render, step, stopped, log){
  const n = arr.length;
  for (let i=1;i<n && !stopped();i++){
    let j = i;
    render({ active:[i] });
    log(`PICK index ${i} (${arr[i]}) to insert`, 'O(n²)', 'O(1)');
    await step();
    while (j>0 && arr[j-1]>arr[j] && !stopped()){
      render({ compare:[j-1,j] });
      await step();
      [arr[j-1],arr[j]] = [arr[j],arr[j-1]];
      log(`SHIFT — swap index ${j-1} and ${j}`, 'O(n²)', 'O(1)');
      j--;
      render({ active:[j] });
      await step();
    }
  }
}
async function mergeSortGen(arr, render, step, stopped, log){
  async function merge(lo, mid, hi){
    const left = arr.slice(lo, mid+1), right = arr.slice(mid+1, hi+1);
    let i=0,j=0,k=lo;
    while (i<left.length && j<right.length && !stopped()){
      render({ compare:[k] });
      await step();
      if (left[i] <= right[j]){ arr[k]=left[i]; i++; } else { arr[k]=right[j]; j++; }
      log(`MERGE — place ${arr[k]} at index ${k}`, 'O(n log n)', 'O(n)');
      render({ active:[k] }); await step();
      k++;
    }
    while (i<left.length && !stopped()){ arr[k]=left[i]; render({active:[k]}); await step(); i++; k++; }
    while (j<right.length && !stopped()){ arr[k]=right[j]; render({active:[k]}); await step(); j++; k++; }
  }
  async function sort(lo, hi){
    if (lo>=hi || stopped()) return;
    const mid = Math.floor((lo+hi)/2);
    await sort(lo, mid);
    await sort(mid+1, hi);
    await merge(lo, mid, hi);
  }
  await sort(0, arr.length-1);
}
async function quickSortGen(arr, render, step, stopped, log){
  async function partition(lo, hi){
    const pivot = arr[hi];
    log(`PIVOT = index ${hi} (${pivot})`, 'O(n log n) avg', 'O(log n)');
    let i = lo-1;
    for (let j=lo;j<hi && !stopped();j++){
      render({ active:[hi], compare:[j] });
      await step();
      if (arr[j] < pivot){
        i++;
        [arr[i],arr[j]] = [arr[j],arr[i]];
        log(`SWAP index ${i} and ${j}`, 'O(n log n) avg', 'O(log n)');
        render({ active:[hi], compare:[i,j] }); await step();
      }
    }
    [arr[i+1],arr[hi]] = [arr[hi],arr[i+1]];
    render({ active:[i+1] }); await step();
    return i+1;
  }
  async function sort(lo, hi){
    if (lo>=hi || stopped()) return;
    const p = await partition(lo, hi);
    await sort(lo, p-1);
    await sort(p+1, hi);
  }
  await sort(0, arr.length-1);
}
async function heapSortGen(arr, render, step, stopped, log){
  const n = arr.length;
  async function heapify(size, i){
    let largest = i, l=2*i+1, r=2*i+2;
    render({ active:[i], compare:[l<size?l:r].filter(x=>x<size) });
    await step();
    if (l<size && arr[l]>arr[largest]) largest=l;
    if (r<size && arr[r]>arr[largest]) largest=r;
    if (largest!==i){
      [arr[i],arr[largest]] = [arr[largest],arr[i]];
      log(`SWAP index ${i} and ${largest}`, 'O(n log n)', 'O(1)');
      render({ active:[i,largest] }); await step();
      await heapify(size, largest);
    }
  }
  for (let i=Math.floor(n/2)-1;i>=0 && !stopped();i--) await heapify(n, i);
  const sorted = [];
  for (let i=n-1;i>0 && !stopped();i--){
    [arr[0],arr[i]] = [arr[i],arr[0]];
    sorted.unshift(i);
    log(`EXTRACT_MAX → placed ${arr[i]} at index ${i}`, 'O(n log n)', 'O(1)');
    render({ sorted });
    await step();
    await heapify(i, 0);
  }
  sorted.unshift(0);
}

registerVisualizer('bubble', { title:'Bubble Sort', desc:'Repeatedly compare adjacent elements and swap them if out of order. The largest values "bubble" to the end each pass.',
  complexities:[{label:'Best',val:'O(n)'},{label:'Average',val:'O(n²)'},{label:'Worst',val:'O(n²)'},{label:'Space',val:'O(1)'}],
  mount:(s,c)=>mountSorting(s,c,'bubble','Bubble Sort',bubbleSortGen) });
registerVisualizer('selection', { title:'Selection Sort', desc:'Repeatedly find the minimum of the unsorted region and swap it into place.',
  complexities:[{label:'Best',val:'O(n²)'},{label:'Average',val:'O(n²)'},{label:'Worst',val:'O(n²)'},{label:'Space',val:'O(1)'}],
  mount:(s,c)=>mountSorting(s,c,'selection','Selection Sort',selectionSortGen) });
registerVisualizer('insertion', { title:'Insertion Sort', desc:'Build a sorted prefix one element at a time, shifting larger values right to make room.',
  complexities:[{label:'Best',val:'O(n)'},{label:'Average',val:'O(n²)'},{label:'Worst',val:'O(n²)'},{label:'Space',val:'O(1)'}],
  mount:(s,c)=>mountSorting(s,c,'insertion','Insertion Sort',insertionSortGen) });
registerVisualizer('merge', { title:'Merge Sort', desc:'Divide the array into halves, sort each recursively, then merge the sorted halves back together.',
  complexities:[{label:'Best',val:'O(n log n)'},{label:'Average',val:'O(n log n)'},{label:'Worst',val:'O(n log n)'},{label:'Space',val:'O(n)'}],
  mount:(s,c)=>mountSorting(s,c,'merge','Merge Sort',mergeSortGen) });
registerVisualizer('quick', { title:'Quick Sort', desc:'Pick a pivot, partition the array around it, then recursively sort each side.',
  complexities:[{label:'Best',val:'O(n log n)'},{label:'Average',val:'O(n log n)'},{label:'Worst',val:'O(n²)'},{label:'Space',val:'O(log n)'}],
  mount:(s,c)=>mountSorting(s,c,'quick','Quick Sort',quickSortGen) });
registerVisualizer('heapsort', { title:'Heap Sort', desc:'Build a max heap from the array, then repeatedly extract the maximum and rebuild the heap.',
  complexities:[{label:'Best',val:'O(n log n)'},{label:'Average',val:'O(n log n)'},{label:'Worst',val:'O(n log n)'},{label:'Space',val:'O(1)'}],
  mount:(s,c)=>mountSorting(s,c,'heapsort','Heap Sort',heapSortGen) });

/* ============================================================
   28. SEARCHING ALGORITHMS
   ============================================================ */
registerVisualizer('linearsearch', {
  title: 'Linear Search', desc: 'Scan every element in order until a match is found (or the array is exhausted).',
  complexities: [{label:'Best',val:'O(1)'},{label:'Average',val:'O(n)'},{label:'Worst',val:'O(n)'}],
  mount(stage, controls){
    let arr = [12, 45, 7, 23, 56, 9, 31, 88, 14];
    let busy = false;
    controls.innerHTML = `
      ${ctrlGroup('Search', `${ctrlInput('lsTarget','target value','number')}${ctrlBtn('btnSearch','Search',{variant:'primary'})}`)}
      ${ctrlDivider()}
      <div class="ctrl-row">${ctrlBtn('btnGenerate','New Array')}${ctrlBtn('btnReset','Reset')}</div>
      ${ctrlHint('Linear search makes no assumption about order — it checks every index until it finds a match.')}
    `;
    function render(h={}){
      stage.innerHTML = `<div class="arr-row">${arr.map((v,i)=>{
        let cls='arr-cell'; if(h.active===i) cls+=' hl-active'; if(h.found===i) cls+=' hl-found'; if(h.discard&&h.discard.includes(i)) cls+=' hl-discard';
        return `<div class="${cls}">${v}<span class="idx">${i}</span></div>`;
      }).join('')}</div>`;
    }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }
    $('#btnSearch',controls).onclick = () => withBusy(async () => {
      const v = parseInt($('#lsTarget',controls).value); if(isNaN(v)) return toast('Enter a target value','error');
      const discard = [];
      for (let i=0;i<arr.length;i++){
        render({active:i, discard:[...discard]});
        Console.log(`CHECK index ${i} (${arr[i]}) == ${v}?`, fmtState(arr), 'O(n)', 'O(1)');
        await sleep(380);
        if (arr[i]===v){ render({found:i, discard}); Console.log(`FOUND at index ${i}`, fmtState(arr), 'O(n)', 'O(1)'); toast(`Found ${v} at index ${i}`); return; }
        discard.push(i);
      }
      render({discard});
      Console.log(`NOT FOUND — ${v} is not in the array`, fmtState(arr), 'O(n)', 'O(1)');
      toast(`${v} not found`);
    });
    $('#btnGenerate',controls).onclick = () => { if(busy) return; arr = Array.from({length:9},()=>Math.floor(Math.random()*90)+1); render(); Console.log('NEW_ARRAY()', fmtState(arr), '—','—'); };
    $('#btnReset',controls).onclick = () => { if(busy) return; render(); Console.log('RESET()', fmtState(arr), '—','—'); };
    render();
    Console.log('Array ready for linear search', fmtState(arr), '—', '—');
    return () => {};
  }
});

registerVisualizer('binarysearch', {
  title: 'Binary Search', desc: 'On a sorted array, repeatedly halve the search range by comparing the target to the middle element.',
  complexities: [{label:'Best',val:'O(1)'},{label:'Average',val:'O(log n)'},{label:'Worst',val:'O(log n)'}],
  mount(stage, controls){
    let arr = [3, 8, 14, 19, 25, 33, 41, 47, 56, 62, 70];
    let busy = false;
    controls.innerHTML = `
      ${ctrlGroup('Search', `${ctrlInput('bsTarget','target value','number')}${ctrlBtn('btnSearch','Search',{variant:'primary'})}`)}
      ${ctrlDivider()}
      <div class="ctrl-row">${ctrlBtn('btnGenerate','New Sorted Array')}${ctrlBtn('btnReset','Reset')}</div>
      ${ctrlHint('Binary search requires a sorted array. Each step eliminates half of the remaining range.')}
    `;
    function render(h={}){
      stage.innerHTML = `<div class="arr-row">${arr.map((v,i)=>{
        let cls='arr-cell'; if(h.active===i) cls+=' hl-active'; if(h.found===i) cls+=' hl-found';
        if (h.range && (i<h.range[0] || i>h.range[1])) cls+=' hl-discard';
        return `<div class="${cls}">${v}<span class="idx">${i}</span></div>`;
      }).join('')}</div>`;
    }
    async function withBusy(fn){ if(busy) return; busy=true; $$('.ctrl-btn',controls).forEach(b=>b.disabled=true); try{await fn();}finally{busy=false;$$('.ctrl-btn',controls).forEach(b=>b.disabled=false);} }
    $('#btnSearch',controls).onclick = () => withBusy(async () => {
      const v = parseInt($('#bsTarget',controls).value); if(isNaN(v)) return toast('Enter a target value','error');
      let lo=0, hi=arr.length-1;
      while (lo<=hi){
        const mid = Math.floor((lo+hi)/2);
        render({active:mid, range:[lo,hi]});
        Console.log(`CHECK mid=${mid} (${arr[mid]}) vs target ${v}  [range ${lo}..${hi}]`, fmtState(arr), 'O(log n)', 'O(1)');
        await sleep(550);
        if (arr[mid]===v){ render({found:mid, range:[lo,hi]}); Console.log(`FOUND at index ${mid}`, fmtState(arr), 'O(log n)', 'O(1)'); toast(`Found ${v} at index ${mid}`); return; }
        if (arr[mid]<v){ lo=mid+1; } else { hi=mid-1; }
      }
      render();
      Console.log(`NOT FOUND — ${v} is not in the array`, fmtState(arr), 'O(log n)', 'O(1)');
      toast(`${v} not found`);
    });
    $('#btnGenerate',controls).onclick = () => { if(busy) return; const set=new Set(); while(set.size<11) set.add(Math.floor(Math.random()*90)+1); arr=[...set].sort((a,b)=>a-b); render(); Console.log('NEW_ARRAY()', fmtState(arr), '—','—'); };
    $('#btnReset',controls).onclick = () => { if(busy) return; render(); Console.log('RESET()', fmtState(arr), '—','—'); };
    render();
    Console.log('Sorted array ready for binary search', fmtState(arr), '—', '—');
    return () => {};
  }
});

/* ============================================================
   INIT
   ============================================================ */
initTheme();
initHeroCanvas();
updateBreadcrumb();
updateSidebarActive();

})();
