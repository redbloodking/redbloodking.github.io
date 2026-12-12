(() => {
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const menu = $('#menu'), nav = $('nav'), dialog = $('dialog');
  function remember(key, value) {
    try { localStorage.setItem('zk-' + key, value); } catch {}
  }
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  const anchors = [...nav.querySelectorAll('a')];
  function scrollSpy() {
    const bottom = window.scrollY + innerHeight >= root.scrollHeight - 3;
    const target = anchors.find(link => link.hash === location.hash);
    const active = window.scrollY < 2 ? (bottom && target || anchors[0]) : bottom ? (target && $(target.hash).getBoundingClientRect().top >= 59 ? target : anchors.at(-1)) :
      anchors.filter(link => $(link.hash).getBoundingClientRect().top <= Math.min(innerHeight * .32, 300)).at(-1) || anchors[0];
    for (const a of anchors) {
      if (a === active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', scrollSpy, {passive:true});
  window.addEventListener('resize', scrollSpy);
  window.addEventListener('load', scrollSpy);
  window.addEventListener('hashchange', scrollSpy);
  const theme = $('#theme');
  theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  theme.onclick = () => {
    const dark = root.dataset.theme !== 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.setAttribute('aria-pressed', String(dark));
    remember('theme', root.dataset.theme);
    window.dispatchEvent(new Event('themechange'));
  };

  const translations = {
    'nav a:nth-child(1)':'简介','nav a:nth-child(2)':'论文','nav a:nth-child(3)':'研究方向',
    'nav a:nth-child(4)':'教育经历','nav a:nth-child(5)':'联系',
    '.eyebrow span':'生物医学工程','h1':'詹泽铠<span>.</span>',
    '#bio':'我在<strong>南方科技大学（SUSTech）</strong>攻读生物医学工程学士学位，主要研究<em>脑电信号解码</em>与<em>脑机接口</em>，探索如何用人工智能理解大脑活动。',
    '.actions span':'联系我','figcaption span':'拖动旋转',
    '#publications h2':'学术论文','.meta span':'arXiv 预印本','time':'2026 年 9 月',
    '#summary':'TriDim 将脑电信号分成三个维度，分别表示通道、片段内的采样点和片段在整段记录中的位置。模型通过跨轴注意力学习三者之间的联系。',
    '.links a span':'代码','#research h2':'研究方向',
    '.topics div:first-child h3':'脑机接口',
    '.topics div:first-child p':'不同人的脑电信号有哪些共同规律？我关注跨被试解码，希望模型也能读懂从未参与训练的新个体的脑电信号。',
    '.topics div:last-child h3':'脑电表征学习',
    '.topics div:last-child p':'一小段波形的形态和更长时间内的变化规律，都可能包含有用的信息。我研究如何让人工智能模型同时学习不同时间尺度下的脑电特征。',
    '#education h2':'教育经历','.degree h3':'南方科技大学','.degree p span':'生物医学工程 · 本科',
    '#friends h2':'友链','footer h2':'联系我','footer p':'欢迎来信讨论 TriDim、脑电解码或潜在的研究合作。',
    '.closing a span':'返回顶部','#copy-bib span':'复制 BibTeX'
  };
  const labels = {'#theme':'切换深色模式','#menu':'导航菜单','nav':'主导航','#close':'关闭',
    '#brain':'脑皮层模型，可拖动或按方向键旋转，按 Home 键复位。','#reset':'恢复初始视角','#copy-email':'复制邮箱地址'};
  const entries = Object.entries(translations).map(([selector,zh]) => [$(selector),$(selector).innerHTML,zh]);
  const aria = Object.entries(labels).map(([selector,zh]) => [$(selector),$(selector).getAttribute('aria-label'),zh]);
  const chinese = () => root.lang === 'zh-CN';
  const originalTitle = document.title;
  function setLanguage(zh) {
    root.lang = zh ? 'zh-CN' : 'en';
    document.title = zh ? '詹泽铠 · 脑电解码与脑机接口' : originalTitle;
    for (const [element, en, cn] of entries) element.innerHTML = zh ? cn : en;
    for (const [element, en, cn] of aria) element.setAttribute('aria-label',zh ? cn : en);
    $('#reset').title = $('#reset').getAttribute('aria-label');
    $('#language').textContent = zh ? 'EN' : '中文';
    $('#language').lang = zh ? 'en' : 'zh-CN';
    scrollSpy();
  }
  if (chinese()) setLanguage(true);
  $('#language').onclick = () => {
    setLanguage(!chinese());
    remember('lang',chinese() ? 'zh' : 'en');
  };

  $('#cite').onclick = () => dialog.showModal();
  $('#close').onclick = () => dialog.close();
  dialog.addEventListener('click',event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  async function copy(source, status) {
    let success = false;
    try {
      await navigator.clipboard.writeText(source.textContent);
      success = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { success = document.execCommand('copy'); } catch {}
      if (success) selection.removeAllRanges();
    }
    status.textContent = success ? (chinese() ? '已复制' : 'Copied') :
      (chinese() ? '已选中文本，请手动复制' : 'Text selected. Copy it manually.');
    clearTimeout(status.timer);
    status.timer = setTimeout(() => status.textContent = '',2600);
  }
  $('#copy-email').onclick = () => copy($('.address a'), $('#toast'));
  $('#copy-bib').onclick = () => copy($('#bib'), $('dialog [role=status]'));

  // Schematic EEG slices. Traces are illustrations, not recorded data.
  const slices = [];
  for (let n = 4; n >= 0; n--) {
    const traces = [];
    for (let row = 0; row < 6; row++) {
      const points = [];
      for (let i = 0; i <= 150; i++) {
        const t = i * .17 + n * .57 + row * 3.4;
        const peak = Math.exp(-Math.pow((i - 88 + row * 5 - n * 6)/19,2));
        const signal = Math.sin(t) * 1.6 + Math.cos(3.4*t) + Math.sin(7.37*t)*.77 + peak*5*Math.sin(t*2.2);
        points.push((i+8) + ',' + (15 + row*17 + signal).toFixed(1));
      }
      traces.push('<polyline points="' + points.join(' ') + '" fill="none" stroke="currentColor" stroke-width="1.35"/>');
    }
    slices.push(`<g transform="translate(${38+24*n} ${65-11*n})"><g class="layer" style="--offset:${(n-2)*3}px">
      <g transform="skewY(17)"><rect width="166" height="116" rx="4" fill="var(--sky)" fill-opacity=".91" stroke="currentColor" stroke-width="1.3"/>
      ${traces.join('')}</g></g></g>`);
  }
  $('#tridim').innerHTML = `<defs><pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r=".9" fill="var(--grid)"/></pattern></defs>
    <rect width="340" height="245" fill="url(#dots)" opacity=".65"/>
    <g opacity=".65" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3"><path d="M38 65l96-44M38 181l96-44M204 232l96-44M204 116l96-44"/></g>
    ${slices.join('')}`;
})();
