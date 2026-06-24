(() => {
  'use strict';

  const books = window.BOOKS || [];
  const state = {
    view: 'home',
    search: '',
    categories: new Set(),
    ages: new Set(),
    topics: new Set(),
    authors: new Set(),
    sort: 'rating',
    visible: 30
  };

  const categoryMeta = {
    '育儿之道': { color: '#c69b58', desc: '理解孩子，也重新理解父母自己。' },
    '育儿之术': { color: '#7f9f84', desc: '喂养、健康与成长中的实用方法。' },
    '绘本书单': { color: '#d68a75', desc: '在真实共读后留下来的故事与图画。' }
  };
  const intentItems = [
    { title:'按年龄寻找', desc:'从 6 月龄到学龄阶段，找到恰好能被孩子接住的书。', type:'view', value:'catalog' },
    { title:'亲子关系', desc:'更温柔地理解冲突、依恋、陪伴与边界。', type:'topic', value:'亲子关系' },
    { title:'情绪管理', desc:'认识愤怒、害怕、失落，也学习如何表达。', type:'topic', value:'情绪管理' },
    { title:'认知与科普', desc:'动物、身体、工程、数学与自然世界。', type:'search', value:'科普' },
    { title:'日常与习惯', desc:'吃饭、睡觉、如厕、整理，慢慢长成自己的样子。', type:'search', value:'日常' },
    { title:'育儿者阅读', desc:'给父母的心理、沟通、健康与养育方法。', type:'category', value:'育儿之道' }
  ];
  const rankConfigs = [
    { key:'favorite', title:'皮卡丘最爱', desc:'在真实家庭阅读中被反复翻开、持续喜欢的五本书。', ids:[15,35,37,38,41] },
    { key:'high', title:'绘本高分', desc:'豆瓣评分靠前的绘本，兼顾评分人数与口碑稳定性。', filter:b=>b.category==='绘本书单', sort:'rating', limit:8 },
    { key:'popular', title:'绘本热评', desc:'拥有更多真实读者评价、讨论度更高的绘本。', filter:b=>b.category==='绘本书单', sort:'raters', limit:8 },
    { key:'emotion', title:'情绪管理', desc:'帮助孩子辨认感受、接纳情绪并学习表达。', filter:b=>(b.keywords||[]).includes('情绪管理'), sort:'rating', limit:8 },
    { key:'age2', title:'2 岁开始', desc:'语言、认知和自主意识快速发展时期的阅读选择。', filter:b=>b.bestage==='2 岁 +', sort:'rating', limit:8 },
    { key:'age3', title:'3 岁开始', desc:'故事理解、想象力与社会交往逐渐展开后的书单。', filter:b=>b.bestage==='3 岁 +', sort:'rating', limit:8 },
    { key:'parent', title:'育儿之道', desc:'关于理解孩子、理解关系，也理解我们自己的书。', filter:b=>b.category==='育儿之道', sort:'id', limit:9 }
  ];

  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const cleanTitle = (book) => (book.title || '未知书名').replace(/^\d+[.、．]\s*/, '');
  const cover = (book) => `./assets/covers/${book.id}.jpg`;
  const escapeHtml = (value='') => String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const rating = (book) => book.rating?.average || 0;
  const raters = (book) => book.rating?.numRaters || 0;
  const formatCount = (count=0) => count >= 10000 ? `${(count/10000).toFixed(1)}万` : String(count);

  function initialize() {
    renderStats();
    renderHero();
    renderIntents();
    renderFeatured();
    renderRankTabs();
    renderRank('favorite');
    renderFilters();
    renderGuideCategories();
    bindEvents();
    parseLocation();
  }

  function renderStats() {
    const topics = new Set(books.flatMap(book => book.keywords || []));
    const authors = new Set(books.map(book => book.author).filter(Boolean));
    $('#stat-books').textContent = books.length;
    $('#stat-topics').textContent = topics.size;
    $('#stat-authors').textContent = authors.size;
  }

  function renderHero() {
    const picks = [40,76,55].map(id => books.find(book => book.id === id)).filter(Boolean);
    $('#hero-books').innerHTML = picks.map(book => `<img class="hero-book" src="${cover(book)}" alt="${escapeHtml(cleanTitle(book))}">`).join('');
  }

  function renderIntents() {
    $('#intent-grid').innerHTML = intentItems.map((item,index) => `
      <button class="intent-card" type="button" data-intent-type="${item.type}" data-intent-value="${escapeHtml(item.value)}">
        <span class="number">0${index+1}</span>
        <div><h3>${item.title}</h3><p>${item.desc}</p></div>
        <span class="arrow">↗</span>
      </button>`).join('');
  }

  function bookCard(book, featured=false) {
    return `
      <article class="${featured ? 'featured-card' : 'book-card'}" tabindex="0" role="button" data-book-id="${book.id}" aria-label="查看《${escapeHtml(cleanTitle(book))}》详情">
        <div class="${featured ? 'featured-cover' : 'book-cover'}">
          <img src="${cover(book)}" alt="${escapeHtml(cleanTitle(book))}" loading="lazy">
          ${featured ? '' : `<span class="book-badge">${escapeHtml(book.bestage || book.category)}</span>`}
        </div>
        <h3>${escapeHtml(cleanTitle(book))}</h3>
        <p>${escapeHtml(book.author || '作者未详')}</p>
        <div class="rating-line"><span class="rating-score">${rating(book) ? rating(book).toFixed(1) : '—'}</span><span>${formatCount(raters(book))} 人评分</span></div>
      </article>`;
  }

  function renderFeatured() {
    const ids = [15,35,37,38,41];
    $('#featured-grid').innerHTML = ids.map(id => books.find(book => book.id === id)).filter(Boolean).map(book => bookCard(book,true)).join('');
  }

  function renderRankTabs() {
    $('#rank-tabs').innerHTML = rankConfigs.map((rank,index) => `<button class="rank-tab ${index===0?'active':''}" type="button" role="tab" data-rank="${rank.key}">${rank.title}</button>`).join('');
  }

  function sorted(list, sort) {
    return [...list].sort((a,b) => {
      if (sort === 'raters') return raters(b)-raters(a);
      if (sort === 'newest') return b.id-a.id;
      if (sort === 'id') return a.id-b.id;
      const diff = rating(b)-rating(a);
      return diff || raters(b)-raters(a);
    });
  }

  function rankBooks(config) {
    if (config.ids) return config.ids.map(id => books.find(book => book.id===id)).filter(Boolean);
    return sorted(books.filter(config.filter),config.sort).slice(0,config.limit);
  }

  function renderRank(key) {
    const config = rankConfigs.find(item => item.key===key) || rankConfigs[0];
    const list = rankBooks(config);
    $$('.rank-tab').forEach(tab => tab.classList.toggle('active',tab.dataset.rank===config.key));
    $('#rank-intro').innerHTML = `<span class="rank-index">COLLECTION / ${String(rankConfigs.indexOf(config)+1).padStart(2,'0')}</span><h2>${config.title}</h2><p>${config.desc}</p><p>${list.length} 本精选</p>`;
    $('#rank-books').innerHTML = list.map((book,index) => `
      <article class="rank-row" data-book-id="${book.id}" tabindex="0" role="button">
        <span class="rank-number">${String(index+1).padStart(2,'0')}</span>
        <img src="${cover(book)}" alt="${escapeHtml(cleanTitle(book))}" loading="lazy">
        <div><h3>${escapeHtml(cleanTitle(book))}</h3><p>${escapeHtml(book.author||'作者未详')}</p><p>${escapeHtml((book.keywords||[]).slice(0,3).join(' · '))}</p></div>
        <div class="rank-score">${rating(book)?rating(book).toFixed(1):'—'}<br><small>${formatCount(raters(book))} 人</small></div>
      </article>`).join('');
  }

  function valuesByFrequency(values, limit) {
    const counts = new Map();
    values.filter(Boolean).forEach(value => counts.set(value,(counts.get(value)||0)+1));
    return [...counts].sort((a,b)=>b[1]-a[1]).slice(0,limit);
  }

  function renderFilterSet(container, values, type) {
    $(container).innerHTML = values.map(([value,count]) => `<button class="filter-option" type="button" data-filter-type="${type}" data-filter-value="${escapeHtml(value)}">${escapeHtml(value)} <small>${count}</small></button>`).join('');
  }

  function renderFilters() {
    renderFilterSet('#category-filters',valuesByFrequency(books.map(b=>b.category),10),'categories');
    renderFilterSet('#age-filters',valuesByFrequency(books.map(b=>b.bestage),14),'ages');
    renderFilterSet('#topic-filters',valuesByFrequency(books.flatMap(b=>b.keywords||[]),30),'topics');
    renderFilterSet('#author-filters',valuesByFrequency(books.map(b=>normalizeAuthor(b.author)),18),'authors');
  }

  function normalizeAuthor(author='') {
    return author.replace(/[【〔\[]?(日|美|英|法|德|加|韩)[】〕\]]?/g,'').replace(/\s*(著|文|图|译|编著|爱心书童书.*)$/,'').trim();
  }

  function filteredBooks() {
    const query = state.search.trim().toLowerCase();
    return sorted(books.filter(book => {
      if (state.categories.size && !state.categories.has(book.category)) return false;
      if (state.ages.size && !state.ages.has(book.bestage)) return false;
      if (state.topics.size && ![...state.topics].some(topic => (book.keywords||[]).includes(topic))) return false;
      if (state.authors.size && ![...state.authors].some(author => normalizeAuthor(book.author).includes(author))) return false;
      if (query) {
        const haystack = [book.title,book.author,book.category,book.bestage,book.recommend,...(book.keywords||[])].filter(Boolean).join(' ').toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    }),state.sort);
  }

  function renderCatalog(resetVisible=true) {
    if (resetVisible) state.visible=30;
    const list = filteredBooks();
    $('#result-count').textContent = list.length;
    $('#book-grid').innerHTML = list.slice(0,state.visible).map(book=>bookCard(book)).join('');
    $('#load-more').hidden = state.visible>=list.length || !list.length;
    $('#empty-state').hidden = !!list.length;
    $$('.filter-option').forEach(button => button.classList.toggle('active',state[button.dataset.filterType].has(button.dataset.filterValue)));
    $$('.sort-control button').forEach(button => button.classList.toggle('active',button.dataset.sort===state.sort));
    renderActiveFilters();
  }

  function renderActiveFilters() {
    const entries = [];
    ['categories','ages','topics','authors'].forEach(type => state[type].forEach(value=>entries.push({type,value})));
    if (state.search) entries.push({type:'search',value:`搜索：${state.search}`});
    $('#active-filters').innerHTML = entries.map(item => `<button class="active-chip" type="button" data-remove-type="${item.type}" data-remove-value="${escapeHtml(item.value)}">${escapeHtml(item.value)} ×</button>`).join('');
  }

  function resetCatalog() {
    state.search='';
    ['categories','ages','topics','authors'].forEach(type=>state[type].clear());
    state.sort='rating';
    $('#catalog-search').value='';
    renderCatalog();
  }

  function renderGuideCategories() {
    $('#guide-categories').innerHTML = Object.entries(categoryMeta).map(([name,meta],index) => `<article class="guide-category"><span>0${index+1}</span><h3>${name==='绘本书单'?'绘本推荐':name}</h3><p>${meta.desc}</p></article>`).join('');
  }

  function openBook(id) {
    const book = books.find(item=>item.id===Number(id));
    if (!book) return;
    const weread = book.wereadRating || {};
    $('#detail-content').innerHTML = `
      <div class="detail-visual">
        <img src="${cover(book)}" alt="${escapeHtml(cleanTitle(book))}">
        <div>
          <p class="eyebrow">${escapeHtml(book.category)}</p>
          <h2 id="detail-title">${escapeHtml(cleanTitle(book))}</h2>
          <p class="detail-author">${escapeHtml(book.author||'作者未详')}</p>
          <div class="detail-meta">${book.bestage?`<span>${escapeHtml(book.bestage)}</span>`:''}<span>馆藏 #${book.id}</span></div>
        </div>
      </div>
      <div class="detail-body">
        <div class="detail-ratings">
          <div class="detail-rating"><span>豆瓣评分</span><strong>${rating(book)?rating(book).toFixed(1):'暂无'}</strong><small> ${formatCount(raters(book))} 人</small></div>
          <div class="detail-rating"><span>微信读书</span><strong>${escapeHtml(weread.title||'暂无')}</strong><small> ${formatCount(weread.total||0)} 人</small></div>
        </div>
        <section class="detail-section"><p class="eyebrow">推荐理由</p><p>${escapeHtml(book.recommend||'暂无推荐语')}</p></section>
        <section class="detail-section"><p class="eyebrow">主题标签</p><div class="detail-tags">${(book.keywords||[]).map(tag=>`<span>${escapeHtml(tag)}</span>`).join('')}</div></section>
        <section class="detail-section"><p class="eyebrow">延伸阅读</p><div class="detail-links">${book.doubanID?`<a href="https://book.douban.com/subject/${encodeURIComponent(book.doubanID)}/" target="_blank" rel="noopener">豆瓣 ↗</a>`:''}${book.xiaohongshu?`<a href="${escapeHtml(book.xiaohongshu)}" target="_blank" rel="noopener">小红书 ↗</a>`:''}</div></section>
      </div>`;
    $('#book-detail').classList.add('show');
    $('#book-detail').setAttribute('aria-hidden','false');
    $('#scrim').classList.add('show');
    document.body.style.overflow='hidden';
  }

  function closeBook() {
    $('#book-detail').classList.remove('show');
    $('#book-detail').setAttribute('aria-hidden','true');
    $('#scrim').classList.remove('show');
    document.body.style.overflow='';
  }

  function setView(view,updateHash=true) {
    state.view=view;
    $$('.view').forEach(element=>element.classList.toggle('active',element.dataset.page===view));
    $$('[data-view]').forEach(button=>button.classList.toggle('active',button.dataset.view===view));
    if (view==='catalog') renderCatalog(false);
    if (updateHash) history.replaceState(null,'',`#${view}`);
    window.scrollTo({top:0,behavior:'smooth'});
  }

  function startSearch(query) {
    state.search=query.trim();
    $('#catalog-search').value=state.search;
    setView('catalog');
    renderCatalog();
  }

  function parseLocation() {
    const view = location.hash.replace('#','');
    if (['home','ranks','catalog','guide'].includes(view)) setView(view,false);
    else setView('home',false);
  }

  function closeMobileFilters() {
    $('#filters').classList.remove('show');
    if (!$('#book-detail').classList.contains('show')) $('#scrim').classList.remove('show');
  }

  function bindEvents() {
    document.addEventListener('click',event=>{
      const viewButton=event.target.closest('[data-view],[data-open-view]');
      if(viewButton){setView(viewButton.dataset.view||viewButton.dataset.openView);return}
      const book=event.target.closest('[data-book-id]');
      if(book){openBook(book.dataset.bookId);return}
      const rank=event.target.closest('[data-rank]');
      if(rank){renderRank(rank.dataset.rank);return}
      const filter=event.target.closest('[data-filter-type]');
      if(filter){const set=state[filter.dataset.filterType];set.has(filter.dataset.filterValue)?set.delete(filter.dataset.filterValue):set.add(filter.dataset.filterValue);renderCatalog();return}
      const remove=event.target.closest('[data-remove-type]');
      if(remove){if(remove.dataset.removeType==='search'){state.search='';$('#catalog-search').value=''}else state[remove.dataset.removeType].delete(remove.dataset.removeValue);renderCatalog();return}
      const intent=event.target.closest('[data-intent-type]');
      if(intent){
        resetCatalog();
        const {intentType:type,intentValue:value}=intent.dataset;
        if(type==='topic')state.topics.add(value);
        if(type==='category')state.categories.add(value);
        if(type==='search')state.search=value;
        setView(type==='view'?value:'catalog');renderCatalog();return
      }
      if(event.target.closest('[data-reset-catalog]'))resetCatalog();
    });
    document.addEventListener('keydown',event=>{
      if((event.key==='Enter'||event.key===' ')&&event.target.matches('[data-book-id]')){event.preventDefault();openBook(event.target.dataset.bookId)}
      if(event.key==='Escape'){closeBook();closeSearch();closeMobileFilters()}
    });
    $('#hero-search-form').addEventListener('submit',event=>{event.preventDefault();startSearch($('#hero-search').value)});
    $('#catalog-search-form').addEventListener('submit',event=>event.preventDefault());
    $('#catalog-search').addEventListener('input',event=>{state.search=event.target.value;renderCatalog()});
    $$('.sort-control button').forEach(button=>button.addEventListener('click',()=>{state.sort=button.dataset.sort;renderCatalog()}));
    $('#load-more').addEventListener('click',()=>{state.visible+=30;renderCatalog(false)});
    $('#reset-filters').addEventListener('click',resetCatalog);
    $('#detail-close').addEventListener('click',closeBook);
    $('#scrim').addEventListener('click',()=>{closeBook();closeMobileFilters()});
    $('#mobile-filter-button').addEventListener('click',()=>{$('#filters').classList.add('show');$('#scrim').classList.add('show')});
    $('#header-search-button').addEventListener('click',openSearch);
    $('#search-close').addEventListener('click',closeSearch);
    $('#overlay-search-form').addEventListener('submit',event=>{event.preventDefault();const value=$('#overlay-search').value;closeSearch();startSearch(value)});
    window.addEventListener('hashchange',parseLocation);
  }

  function openSearch() {
    $('#search-overlay').classList.add('show');
    $('#search-overlay').setAttribute('aria-hidden','false');
    setTimeout(()=>$('#overlay-search').focus(),200);
    document.body.style.overflow='hidden';
  }
  function closeSearch() {
    $('#search-overlay').classList.remove('show');
    $('#search-overlay').setAttribute('aria-hidden','true');
    $('#overlay-search').value='';
    if(!$('#book-detail').classList.contains('show'))document.body.style.overflow='';
  }

  initialize();
})();
