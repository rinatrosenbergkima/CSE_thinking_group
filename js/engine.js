/* Page rendering engine — reads window.PAGE (defined in content.js) and builds the DOM.
   Text changes: edit content.js only. Style changes: edit css/style.css only.
   This file is shared infrastructure and rarely needs editing. */
(function () {
  var P = window.PAGE || {};
  var LANGS = (P.languages && P.languages.length) ? P.languages : ['he'];
  var UI = {
    he: { other: 'English', dir: 'rtl', soon: 'יפורסם בהמשך', open: 'לפתיחה', menu: 'בחירת פרק' },
    en: { other: 'עברית', dir: 'ltr', soon: 'Coming soon', open: 'Open', menu: 'Choose a section' }
  };
  var state = { lang: LANGS[0], tab: null, menu: false };

  function pickLang() {
    var q = (location.search.match(/[?&]lang=(he|en)/) || [])[1];
    var saved = null;
    try { saved = localStorage.getItem('page-lang'); } catch (e) {}
    [q, saved].forEach(function (c) { if (!state.picked && c && LANGS.indexOf(c) >= 0) { state.lang = c; state.picked = true; } });
  }

  function t(o) {
    if (o == null) return '';
    if (typeof o === 'string') return o;
    return o[state.lang] != null ? o[state.lang] : (o[LANGS[0]] != null ? o[LANGS[0]] : '');
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* **bold** and blank-line paragraphs are the only markup content.js may use */
  function rich(s) {
    return esc(s).split(/\n\s*\n/).map(function (p) {
      return '<p>' + p.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function link(url, label, cls) {
    var a = el('a', cls, esc(label));
    a.href = url;
    if (!/^#/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; }
    else a.addEventListener('click', function (ev) { var id = url.slice(1); if (sectionById(id)) { ev.preventDefault(); go(id); } });
    return a;
  }
  function sectionById(id) { return (P.sections || []).filter(function (s) { return s.id === id; })[0]; }

  var BLOCKS = {
    text: function (b) { return el('div', 'pg-text', rich(t(b.text))); },
    list: function (b) {
      var ul = el(b.ordered ? 'ol' : 'ul', 'pg-list');
      (b.items || []).forEach(function (it) { ul.appendChild(el('li', null, esc(t(it)))); });
      return ul;
    },
    links: function (b) {
      var ul = el('ul', 'pg-links');
      (b.items || []).forEach(function (it) {
        var li = el('li');
        if (it.url) li.appendChild(link(it.url, t(it.label))); else li.appendChild(el('span', 'pg-soon', esc(t(it.label)) + ' - ' + esc(UI[state.lang].soon)));
        if (it.note) li.appendChild(el('span', 'pg-note', esc(t(it.note))));
        ul.appendChild(li);
      });
      return ul;
    },
    cards: function (b) {
      var box = el('div', 'pg-cards');
      (b.items || []).forEach(function (it) {
        var c = el('div', 'pg-card' + (it.url ? '' : ' pg-card-soon'));
        if (it.tag) c.appendChild(el('div', 'pg-tag', esc(t(it.tag))));
        c.appendChild(el('h3', null, esc(t(it.title))));
        if (it.text) c.appendChild(el('div', 'pg-card-text', rich(t(it.text))));
        if (it.url) c.appendChild(link(it.url, t(it.link_label) || UI[state.lang].open, 'pg-btn'));
        box.appendChild(c);
      });
      return box;
    },
    schedule: function (b) {
      var ol = el('ol', 'pg-schedule');
      (b.items || []).forEach(function (it) {
        var li = el('li', 'pg-step' + (it.status ? ' pg-' + it.status : ''));
        li.appendChild(el('div', 'pg-date', esc(t(it.date) || UI[state.lang].soon)));
        var body = el('div', 'pg-step-body');
        body.appendChild(el('h3', null, esc(t(it.title))));
        if (it.text) body.appendChild(el('div', 'pg-step-text', rich(t(it.text))));
        if (it.url) body.appendChild(link(it.url, t(it.link_label) || UI[state.lang].open, 'pg-btn'));
        li.appendChild(body);
        ol.appendChild(li);
      });
      return ol;
    },
    image: function (b) {
      var f = el('figure', 'pg-figure');
      var img = el('img'); img.src = b.src; img.alt = t(b.alt) || '';
      f.appendChild(img);
      if (b.caption) f.appendChild(el('figcaption', null, esc(t(b.caption))));
      return f;
    },
    placeholder: function (b) { return el('div', 'pg-placeholder', esc(t(b.text) || UI[state.lang].soon)); }
  };

  function renderSection(s) {
    var sec = el('section', 'pg-section'); sec.id = s.id;
    sec.appendChild(el('h2', null, esc(t(s.title))));
    (s.blocks || []).forEach(function (b) {
      var f = BLOCKS[b.type];
      if (f) sec.appendChild(f(b));
    });
    return sec;
  }

  function menuShown() { var b = document.querySelector('#page .pg-menu-btn'); return !!(b && b.offsetParent !== null); }
  function setMenu(open, focusIn) {
    if (state.menu === open) return;
    state.menu = open;
    var wrap = document.querySelector('#page .pg-tabnav');
    if (!wrap) return;
    wrap.classList.toggle('open', open);
    var mb = wrap.querySelector('.pg-menu-btn');
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (focusIn) (open ? (wrap.querySelector('.pg-tab.on') || wrap.querySelector('.pg-tab')) : mb).focus();
  }
  function tabKeys(ev) {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('#page .pg-tab'));
    var i = tabs.indexOf(ev.currentTarget), n = tabs.length, j = -1;
    var rtl = (UI[state.lang] || UI.he).dir === 'rtl';
    if (ev.key === 'ArrowDown') j = i + 1;
    else if (ev.key === 'ArrowUp') j = i - 1;
    else if (ev.key === 'ArrowRight') j = rtl ? i - 1 : i + 1;
    else if (ev.key === 'ArrowLeft') j = rtl ? i + 1 : i - 1;
    else if (ev.key === 'Home') j = 0;
    else if (ev.key === 'End') j = n - 1;
    else if (ev.key === 'Tab' && state.menu) { setMenu(false, false); return; }
    else return;
    ev.preventDefault();
    tabs[(j + n) % n].focus();
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && state.menu) { ev.preventDefault(); setMenu(false, true); }
  });
  document.addEventListener('click', function (ev) {
    if (!state.menu) return;
    var wrap = document.querySelector('#page .pg-tabnav');
    if (wrap && !wrap.contains(ev.target)) setMenu(false, false);
  });

  function go(id, fromTab) {
    state.tab = id;
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
    render();
    if (fromTab) {
      var f = menuShown() ? document.querySelector('#page .pg-menu-btn') : document.querySelector('#page .pg-tab.on');
      if (f) f.focus();
    }
    var target = document.getElementById(id);
    if (target && P.layout !== 'tabs') target.scrollIntoView({ behavior: 'smooth' });
  }

  function render() {
    var root = document.getElementById('page');
    var ui = UI[state.lang] || UI.he;
    document.documentElement.lang = state.lang;
    document.documentElement.dir = ui.dir;
    root.innerHTML = '';
    root.dir = ui.dir;

    var head = el('header', 'pg-head');
    var top = el('div', 'pg-top');
    var logos = el('div', 'pg-logos');
    (P.logos || []).forEach(function (l) {
      var img = el('img'); img.src = l.src; img.alt = t(l.alt) || '';
      if (l.href) { var a = el('a'); a.href = l.href; a.target = '_blank'; a.rel = 'noopener'; a.appendChild(img); logos.appendChild(a); }
      else logos.appendChild(img);
    });
    top.appendChild(logos);
    if (LANGS.length > 1) {
      var lb = el('button', 'pg-lang', esc(ui.other));
      lb.addEventListener('click', function () {
        state.lang = LANGS[(LANGS.indexOf(state.lang) + 1) % LANGS.length];
        try { localStorage.setItem('page-lang', state.lang); } catch (e) {}
        render();
      });
      top.appendChild(lb);
    }
    head.appendChild(top);
    head.appendChild(el('h1', null, esc(t(P.title))));
    if (P.subtitle) head.appendChild(el('div', 'pg-sub', esc(t(P.subtitle))));
    if (P.intro) head.appendChild(el('div', 'pg-intro', rich(t(P.intro))));
    root.appendChild(head);

    var sections = P.sections || [];
    var main = el('main', 'pg-main');
    if (P.layout === 'tabs' && sections.length) {
      if (!sectionById(state.tab)) state.tab = sections[0].id;
      var wrap = el('div', 'pg-tabnav' + (state.menu ? ' open' : ''));
      var cur = t(sectionById(state.tab).title);
      var mb = el('button', 'pg-menu-btn', '<span class="pg-menu-label">' + esc(cur) + '</span><span class="pg-menu-icon" aria-hidden="true"></span>');
      mb.type = 'button';
      mb.setAttribute('aria-expanded', state.menu ? 'true' : 'false');
      mb.setAttribute('aria-controls', 'pg-tablist');
      mb.setAttribute('aria-label', ui.menu + ': ' + cur);
      mb.addEventListener('click', function () { setMenu(!state.menu, true); });
      mb.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); setMenu(true, true); }
      });
      wrap.appendChild(mb);
      var nav = el('nav', 'pg-tabs'); nav.setAttribute('role', 'tablist'); nav.id = 'pg-tablist';
      sections.forEach(function (s) {
        var b = el('button', 'pg-tab' + (s.id === state.tab ? ' on' : ''), esc(t(s.title)));
        b.type = 'button';
        b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', s.id === state.tab ? 'true' : 'false');
        b.setAttribute('data-id', s.id);
        b.addEventListener('click', function () { state.menu = false; go(s.id, true); });
        b.addEventListener('keydown', tabKeys);
        nav.appendChild(b);
      });
      wrap.appendChild(nav);
      root.appendChild(wrap);
      main.appendChild(renderSection(sectionById(state.tab)));
    } else {
      sections.forEach(function (s) { main.appendChild(renderSection(s)); });
    }
    root.appendChild(main);
    if (P.footer) root.appendChild(el('footer', 'pg-foot', rich(t(P.footer))));
  }

  pickLang();
  var h0 = (location.hash || '').replace('#', '');
  if (sectionById(h0)) state.tab = h0;
  render();
  if (h0 && P.layout !== 'tabs' && document.getElementById(h0)) document.getElementById(h0).scrollIntoView();
})();
