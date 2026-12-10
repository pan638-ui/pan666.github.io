/* ==========================================================================
   《村口的等待》交互脚本
   1) 章节导航与滚动渐显   2) 双线时间轴   3) 轻互动
   4) 详情弹层             5) 主题卡片生成与保存
   ========================================================================== */
(function () {
  'use strict';

  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.documentElement.classList.add('js');

  /* ---------------------------------------------------------------- 1. 导航 */
  var sections = $$('.page');
  var railBtns = $$('.rail button');

  function goTo(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  $$('[data-go]').forEach(function (btn) {
    btn.addEventListener('click', function () { goTo(btn.getAttribute('data-go')); });
  });

  // 当前章节高亮
  if ('IntersectionObserver' in window) {
    var navObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        railBtns.forEach(function (b) {
          b.classList.toggle('on', b.getAttribute('data-go') === id);
        });
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    sections.forEach(function (s) { navObs.observe(s); });
  } else if (railBtns[0]) {
    railBtns[0].classList.add('on');
  }

  /* ------------------------------------------------------------ 2. 滚动渐显 */
  var rvEls = $$('.rv');
  if ('IntersectionObserver' in window) {
    var rvObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        rvObs.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    rvEls.forEach(function (el, i) {
      el.style.setProperty('--d', Math.min(i, 6) * 60 + 'ms');
      rvObs.observe(el);
    });
  } else {
    rvEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* -------------------------------------------------------------- 3. 数字 */
  function animateNumber(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    if (!isFinite(target)) return;
    if (reduceMotion) { el.textContent = target.toFixed(dec); return; }
    var start = null, dur = 1400;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);            // easeOutCubic
      el.textContent = (target * e).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target.toFixed(dec);
    }
    requestAnimationFrame(step);
  }

  var dataStrip = $('.data-strip');
  if (dataStrip && 'IntersectionObserver' in window) {
    var numObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        $$('[data-count]', dataStrip).forEach(animateNumber);
        numObs.disconnect();
      });
    }, { threshold: 0.4 });
    numObs.observe(dataStrip);
  }

  /* ---------------------------------------------------- 4. 双线时间轴切换 */
  var tabs = $$('.tab');
  var tracks = $$('.tl-track');

  function showLine(line) {
    tabs.forEach(function (t) {
      t.setAttribute('aria-selected', String(t.getAttribute('data-line') === line));
    });
    tracks.forEach(function (tr) {
      var on = tr.getAttribute('data-line') === line;
      tr.hidden = !on;
      tr.classList.remove('run');
      if (on) {
        void tr.offsetWidth;   // 触发重排，让入场动画重新播放
        tr.classList.add('run');
      }
    });
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () { showLine(t.getAttribute('data-line')); });
  });

  /* ------------------------------------------------------- 5. 点选与轻互动 */
  $$('.duo-col').forEach(function (col) {
    var note = $('.chip-note', col);
    $$('.chip', col).forEach(function (chip) {
      chip.addEventListener('click', function () {
        var already = chip.classList.contains('on');
        $$('.chip', col).forEach(function (c) { c.classList.remove('on'); });
        if (already) { note.textContent = ''; note.classList.remove('in'); return; }
        chip.classList.add('on');
        note.textContent = chip.getAttribute('data-note') || '';
        note.classList.remove('in');
        void note.offsetWidth;
        note.classList.add('in');
      });
    });
  });

  var answer = $('.ask-answer');
  var sayText = $('.say-text');
  $$('.opt').forEach(function (opt) {
    opt.addEventListener('click', function () {
      $$('.opt').forEach(function (o) { o.classList.remove('on'); });
      opt.classList.add('on');
      if (sayText) sayText.textContent = opt.getAttribute('data-say') || '';
      if (answer) answer.classList.add('show');
    });
  });

  /* -------------------------------------------------------------- 6. 弹层 */
  var sheet       = $('#sheet');
  var sheetTitle  = $('#sheetTitle');
  var sheetKicker = $('#sheetKicker');
  var sheetMeta   = $('#sheetMeta');
  var sheetBody   = $('#sheetBody');
  var lastFocus   = null;

  function openSheet(data, isStory) {
    lastFocus = document.activeElement;
    sheetKicker.textContent = isStory ? '湖北 · 志愿者故事' : '湖北 · 帮扶项目';
    sheetTitle.textContent = data.title || '';
    sheetMeta.innerHTML = '';
    [['服务对象', data.o], ['开展地区', data.a]].forEach(function (pair) {
      if (!pair[1]) return;
      var d = document.createElement('div');
      var label = isStory ? (pair[0] === '服务对象' ? '人物' : '地点') : pair[0];
      var span = document.createElement('span');
      span.textContent = label;
      d.appendChild(span);
      d.appendChild(document.createTextNode(pair[1]));
      sheetMeta.appendChild(d);
    });
    sheetBody.textContent = data.body || '';
    sheetBody.className = isStory ? 'sheet-body sheet-quote' : 'sheet-body';
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { $('#sheetClose').focus(); }, 260);
  }

  function closeSheet() {
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  $$('.proj').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openSheet({
        title: btn.getAttribute('data-title'),
        o: btn.getAttribute('data-o'),
        a: btn.getAttribute('data-a'),
        body: btn.getAttribute('data-body')
      }, false);
    });
  });

  $$('.vol-item').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openSheet({
        title: btn.getAttribute('data-title'),
        o: btn.getAttribute('data-o'),
        a: btn.getAttribute('data-a'),
        body: btn.getAttribute('data-body')
      }, true);
    });
  });

  $('#sheetClose').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });

  /* -------------------------------------------------------- 7. 主题卡片 */
  var canvas    = $('#cardCanvas');
  var ctx       = canvas.getContext('2d');
  var cardModal = $('#cardModal');
  var cardImg   = $('#cardImg');
  var cardDown  = $('#cardDown');
  var msgInput  = $('#msg');
  var countEl   = $('#count');
  var toastEl   = $('#toast');
  var toastTimer = null;

  var C = {
    paper: '#F7F3EA',
    ink:   '#2B2721',
    ink2:  '#5C5449',
    ink3:  '#918878',
    green: '#2F4A3C',
    brown: '#A96639'
  };
  var SERIF = '"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif';

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1900);
  }

  function spacedWidth(text, spacing) {
    var w = 0;
    for (var i = 0; i < text.length; i++) w += ctx.measureText(text[i]).width + spacing;
    return w - (text.length ? spacing : 0);
  }

  function drawSpaced(text, x, y, spacing, align) {
    var w = spacedWidth(text, spacing);
    var cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    for (var i = 0; i < text.length; i++) {
      ctx.fillText(text[i], cx, y);
      cx += ctx.measureText(text[i]).width + spacing;
    }
    return w;
  }

  function wrap(text, maxW, maxLines) {
    var lines = [], cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === '\n') { lines.push(cur); cur = ''; continue; }
      var test = cur + ch;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = ch; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].replace(/.$/, '…');
    }
    return lines;
  }

  function drawCard(text) {
    var W = 1080, H = 1440;
    var paper = 'rgb(247,243,234)';

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);

    // 极淡的赭与墨
    var g1 = ctx.createRadialGradient(W * 1.05, H * -0.05, 0, W * 1.05, H * -0.05, W * 0.95);
    g1.addColorStop(0, 'rgba(169,102,57,0.11)');
    g1.addColorStop(1, 'rgba(169,102,57,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);

    var g2 = ctx.createRadialGradient(-W * 0.08, H * 1.05, 0, -W * 0.08, H * 1.05, W * 0.85);
    g2.addColorStop(0, 'rgba(47,74,60,0.11)');
    g2.addColorStop(1, 'rgba(47,74,60,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

    // 纸纹
    for (var i = 0; i < 5200; i++) {
      var x = Math.random() * W, y = Math.random() * H;
      ctx.fillStyle = 'rgba(70,58,44,' + (Math.random() * 0.05 + 0.01).toFixed(3) + ')';
      ctx.fillRect(x, y, 1.4, 1.4);
    }

    // 双线画框
    ctx.strokeStyle = 'rgba(47,74,60,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 46, W - 92, H - 92);
    ctx.strokeStyle = 'rgba(47,74,60,0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(60, 60, W - 120, H - 120);

    // 顶部小字
    ctx.textAlign = 'left';
    ctx.fillStyle = C.ink3;
    ctx.font = '25px ' + SERIF;
    drawSpaced('乡村留守 · 湖北', W / 2, 156, 11, 'center');

    // 右侧竖排主标题
    var title = '把陪伴还给村口';
    var colors = [C.ink, C.brown, C.brown, C.green, C.green, C.green];
    var step = 108, tSize = 90;
    ctx.font = '600 ' + tSize + 'px ' + SERIF;
    var tx = W - 148;
    for (var t = 0; t < title.length; t++) {
      ctx.fillStyle = colors[t];
      ctx.fillText(title[t], tx, 306 + t * step);
    }

    // 竖向细线
    ctx.strokeStyle = 'rgba(43,39,33,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(884, 300);
    ctx.lineTo(884, 300 + 5 * step + 90);
    ctx.stroke();

    // 留言正文
    var body = (text || '').trim() || '多一份陪伴，多一次关心。';
    ctx.fillStyle = C.ink;
    ctx.font = '58px ' + SERIF;
    var lines = wrap(body, 604, 4);
    var lh = 108;
    var blockH = (lines.length - 1) * lh;
    var startY = 690 - blockH / 2;               // 整体垂直居中
    for (var l = 0; l < lines.length; l++) {
      ctx.fillStyle = C.ink;
      ctx.fillText(lines[l], 206, startY + l * lh);
    }

    // 引线（贴住整段留言）
    ctx.strokeStyle = 'rgba(169,102,57,0.34)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(152, startY - 56);
    ctx.lineTo(152, startY + blockH + 16);
    ctx.stroke();

    // 引导小字
    ctx.fillStyle = C.ink3;
    ctx.font = '24px ' + SERIF;
    drawSpaced('把这句话，留在村口', 206, startY + lines.length * lh + 26, 5, 'left');

    // 印章
    var s = 122, sx = 120, sy = 1036;
    ctx.save();
    ctx.translate(sx + s / 2, sy + s / 2);
    ctx.rotate(-0.04);
    ctx.strokeStyle = 'rgba(169,102,57,0.8)';
    ctx.lineWidth = 3;
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(169,102,57,0.5)';
    ctx.strokeRect(-s / 2 + 7, -s / 2 + 7, s - 14, s - 14);
    ctx.fillStyle = 'rgba(169,102,57,0.88)';
    ctx.font = '600 38px ' + SERIF;
    ctx.textAlign = 'center';
    ctx.fillText('微', 0, -6);
    ctx.fillText('光', 0, 38);
    ctx.textAlign = 'left';
    ctx.restore();

    // 落款区
    ctx.strokeStyle = 'rgba(43,39,33,0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(120, 1218);
    ctx.lineTo(W - 120, 1218);
    ctx.stroke();

    ctx.fillStyle = C.green;
    ctx.font = '600 29px ' + SERIF;
    drawSpaced('村口的等待 · 把陪伴还给湖北乡村', 120, 1278, 3, 'left');

    ctx.fillStyle = C.ink3;
    ctx.font = '21px ' + SERIF;
    drawSpaced('扫码走进湖北乡村的村口', 120, 1318, 2, 'left');
  }

  function currentText() {
    return (msgInput && msgInput.value || '').trim();
  }

  function openCard(text) {
    try {
      drawCard(text);
      var url = canvas.toDataURL('image/png');
      cardImg.src = url;
      cardDown.href = url;
      cardModal.classList.add('open');
      document.body.style.overflow = 'hidden';
    } catch (err) {
      toast('当前环境不支持生成图片，请部署到网页后使用');
      if (window.console) console.error(err);
    }
  }

  function closeCard() {
    cardModal.classList.remove('open');
    document.body.style.overflow = '';
  }

  if (msgInput && countEl) {
    msgInput.addEventListener('input', function () {
      countEl.textContent = String(msgInput.value.length);
    });
  }

  var genBtn = $('#genBtn');
  if (genBtn) {
    genBtn.addEventListener('click', function () {
      var t = currentText();
      if (!t) {
        if (msgInput) msgInput.focus();
        toast('写一句想说的话，再生成卡片');
        return;
      }
      openCard(t);
    });
  }

  var saveAgain = $('#saveAgain');
  if (saveAgain) {
    saveAgain.addEventListener('click', function () {
      openCard(currentText() || '留守不是遥远的故事。多一份陪伴，多一次关心。');
    });
  }

  cardModal.addEventListener('click', function (e) {
    if (e.target === cardModal) closeCard();
  });
  $('#cardClose').addEventListener('click', closeCard);
  $('#cardEdit').addEventListener('click', function () {
    closeCard();
    setTimeout(function () {
      document.getElementById('p5').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      setTimeout(function () { if (msgInput) msgInput.focus(); }, 520);
    }, 120);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (sheet.classList.contains('open')) closeSheet();
    if (cardModal.classList.contains('open')) closeCard();
  });

  /* ------------------------------------------------------------ 8. 小动效 */
  var heroArt = $('.hero-art');
  if (heroArt && !reduceMotion) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.pageYOffset;
        if (y < window.innerHeight) {
          heroArt.style.transform = 'translateY(' + (y * 0.07).toFixed(2) + 'px)';
        }
        ticking = false;
      });
    }, { passive: true });
  }

  var topbar = $('.topbar');
  if (topbar) {
    var dimmed = false;
    window.addEventListener('scroll', function () {
      var now = window.pageYOffset > window.innerHeight * 0.72;
      if (now !== dimmed) {
        dimmed = now;
        topbar.style.opacity = dimmed ? '0' : '1';
      }
    }, { passive: true });
  }

  // 带 hash 直接进入时，补一次定位
  if (location.hash) {
    var target = document.getElementById(location.hash.slice(1));
    if (target) setTimeout(function () { target.scrollIntoView({ block: 'start' }); }, 60);
  }
})();
