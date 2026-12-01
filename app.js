/* 行测训练助手 · 应用逻辑 */
(function () {
  const $ = (s) => document.querySelector(s);
  const LEVELS = window.XS_LEVELS;
  const MODULES = window.XS_MODULES;

  /* ---------- 本地存储 ---------- */
  const KEY = 'xs_suduan_v1';
  let store = { levels: {} };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) store = JSON.parse(raw) || { levels: {} };
  } catch (e) {}
  if (!store.levels) store.levels = {};
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
  };
  const st = (id) => store.levels[id] || (store.levels[id] = { total: 0, correct: 0, timeSum: 0 });
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '—');
  const secs = (ms) => (ms > 0 ? (ms / 1000).toFixed(1) + 's' : '—');
  // 分:秒，用于总用时
  const mmss = (ms) => {
    const t = Math.max(0, Math.floor(ms / 1000));
    const m = String(Math.floor(t / 60)).padStart(2, '0');
    const s = String(t % 60).padStart(2, '0');
    return m + ':' + s;
  };

  /* ---------- 视图与返回栈 ----------
   * 每进一级界面就往 history 压一条记录，系统返回（手势 / 虚拟键）时
   * 只会退到上一个界面，不会直接关掉网页。
   */
  const VIEWS = ['home', 'mod', 'level', 'stat', 'soon'];
  const stack = [{ v: 'home' }];
  let curIdx = 0;
  let cur = 'home';
  let curEntry = stack[0];
  let curLevel = null;
  let levelId = null;
  let levelTab = 'learn';
  let quiz = null;

  history.replaceState({ i: 0 }, '');

  function paint(v) {
    cur = v;
    if (v !== 'level') pauseTimer();
    VIEWS.forEach((n) => {
      const el = $('#view-' + n);
      if (el) el.hidden = n !== v;
    });

    // 底部导航只在首页和两个 tab 页出现
    const withTabs = curEntry.v === 'home' || !!curEntry.tab;
    $('#tabbar').hidden = !withTabs;
    document.body.classList.toggle('has-tabs', withTabs);

    const activeTab = curEntry.tab || (curEntry.v === 'home' ? 'home' : '');
    document.querySelectorAll('.tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.tab === activeTab);
    });

    $('#topTitle').textContent = curLevel
      ? '第' + curLevel.cn + '关 · ' + curLevel.name
      : '行测训练助手';
    $('#btnBack').hidden = curIdx <= 0;
    window.scrollTo(0, 0);
  }

  function paintEntry(e) {
    if (!e) e = stack[0];
    curEntry = e;
    if (e.v === 'home') { curLevel = null; renderHome(); paint('home'); return; }
    if (e.v === 'mod') { curLevel = null; renderMod(); paint('mod'); return; }
    if (e.v === 'stat') { curLevel = null; renderStat(); paint('stat'); return; }
    if (e.v === 'soon') { curLevel = null; renderSoon(e); paint('soon'); return; }
    if (e.v === 'level') { renderLevel(e); paint('level'); return; }
  }

  function go(entry) {
    stack.length = curIdx + 1;
    stack.push(entry);
    curIdx = stack.length - 1;
    history.pushState({ i: curIdx }, '');
    paintEntry(entry);
  }

  function goHome() {
    if (curIdx <= 0) { paintEntry(stack[0]); return; }
    history.go(-curIdx);
  }

  function switchTab(tab) {
    if (tab === 'home') { goHome(); return; }
    const entry = tab === 'logic'
      ? { v: 'soon', tab: 'logic', title: '逻辑训练', icon: '🎯' }
      : { v: 'soon', tab: 'me', title: '个人中心', icon: '👤' };
    if (curIdx === 0) {
      go(entry);
    } else {
      stack[curIdx] = entry;
      history.replaceState({ i: curIdx }, '');
      paintEntry(entry);
    }
  }

  window.addEventListener('popstate', (e) => {
    const i = e.state && typeof e.state.i === 'number' ? e.state.i : 0;

    // 回顾弹层开着时，返回先关弹层
    if (cur === 'level' && !$('#review').hidden) {
      $('#review').hidden = true;
      history.pushState({ i: curIdx }, '');
      return;
    }

    // 训练中（已经答过题）按返回：先确认，取消就把这条历史重新压回去
    const busy = quiz && quiz.id === levelId && !quiz.finished && quiz.answered > 0;
    if (cur === 'level' && busy) {
      if (!confirm('退出本组练习？本组进度不会保存。')) {
        history.pushState({ i: curIdx }, '');
        paint('level');
        return;
      }
      pauseTimer();
    }

    curIdx = i;
    paintEntry(stack[i]);
  });

  /* ---------- 首页：模块总览 ---------- */
  function renderHome() {
    renderReport();
    $('#moduleList').innerHTML = MODULES.map((m) =>
      '<div class="mod card" data-mod="' + m.id + '" style="--c:' + m.color + '">' +
        '<div class="mod-icon">' + m.ch + '</div>' +
        '<div class="mod-body">' +
          '<h3>' + m.name + '</h3>' +
          '<p>' + m.desc + '</p>' +
        '</div>' +
      '</div>'
    ).join('');
  }

  function renderReport() {
    let total = 0, correct = 0;
    const played = [];
    LEVELS.forEach((L) => {
      const s = st(L.id);
      total += s.total;
      correct += s.correct;
      if (s.total > 0) played.push({ L, s, rate: s.correct / s.total, avg: s.timeSum / s.total });
    });

    $('#repRate').textContent = total ? pct(correct, total) : '—';
    $('#repQty').textContent = total;

    if (!played.length) {
      $('#repTitle').textContent = '专属提分报告待生成';
      $('#repText').textContent =
        '还没有训练数据。先完成一组速算练习，我就会按你的正确率和答题节奏生成诊断。';
      $('#repFocus').textContent = '未开始';
      return;
    }

    const worst = played.slice().sort((a, b) => a.rate - b.rate)[0];
    const slow = played.slice().sort((a, b) => b.avg - a.avg)[0];

    $('#repTitle').textContent = '您的专属提分报告已生成';
    $('#repFocus').textContent = '基础计算与速算';
    $('#repText').textContent =
      '最新阶段诊断已完成：第' + worst.L.cn + '关 · ' + worst.L.name +
      ' 正确率最低（' + pct(worst.s.correct, worst.s.total) + '）；第' + slow.L.cn + '关 · ' +
      slow.L.name + ' 相对节奏最慢（平均 ' + secs(slow.avg) + '）。点击查看完整强化建议。';
  }

  /* ---------- 速算技巧闯关（模块页） ---------- */
  function renderMod() {
    let total = 0, correct = 0;
    LEVELS.forEach((L) => { const s = st(L.id); total += s.total; correct += s.correct; });
    $('#ovTotal').textContent = total;
    $('#ovRate').textContent = pct(correct, total);

    $('#levelList').innerHTML = LEVELS.map((L) => {
      const s = st(L.id);
      const has = s.total > 0;
      return (
        '<div class="level card" style="--c:' + L.color + '">' +
          '<div class="lv-top">' +
            '<div class="lv-icon">' + L.emoji + '</div>' +
            '<div class="lv-text">' +
              '<h3>第' + L.cn + '关 · ' + L.name + '</h3>' +
              '<p>' + L.tagline + '</p>' +
            '</div>' +
          '</div>' +
          (has
            ? '<div class="lv-stats">' +
                '<div><span>正确率</span><b>' + pct(s.correct, s.total) + '</b></div>' +
                '<div><span>平均每题用时</span><b>' + secs(s.timeSum / s.total) + '</b></div>' +
                '<div><span>累计题量</span><b>' + s.total + '</b></div>' +
              '</div>'
            : '') +
          '<div class="lv-actions">' +
            (has ? '<button class="btn ghost" data-clear="' + L.id + '">清空历史统计</button>' : '') +
            '<button class="btn primary" data-open="' + L.id + '" style="flex:1">' +
              (has ? '进入本关' : '开始学习') +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  /* ---------- 关卡页 ---------- */
  // 兼容两种写法：新的 { sections, tips } 结构，和老的 [{t,p}] 数组
  function sectionsOf(L) {
    const raw = L.learn;
    if (raw && raw.sections) return raw;
    return {
      sections: (raw || []).map((b) => ({ title: b.t, tag: '要点', type: 'text', body: b.p }))
    };
  }

  function renderLevel(e) {
    const L = LEVELS.find((x) => x.id === e.id);
    if (!L) { renderMod(); paint('mod'); return; }
    levelId = L.id;
    curLevel = L;
    renderLearnSections(L);

    if (e.tab === 'quiz') {
      if (e.auto && (!quiz || quiz.id !== levelId)) {
        e.auto = false;
        startQuiz();
      } else {
        setLevelTab('quiz');
      }
    } else {
      setLevelTab('learn');
    }
  }

  function renderLearnSections(L) {
    const data = sectionsOf(L);

    $('#learnBody').innerHTML = data.sections.map((sec) => {
      const head =
        '<div class="sec-head"><h3>' + sec.title + '</h3>' +
        '<span class="chip">' + (sec.tag || '要点') + '</span></div>';

      if (sec.type === 'example') {
        return '<div class="card sec ex">' + head +
          (sec.expr ? '<div class="ex-expr">' + sec.expr + '</div>' : '') +
          (sec.rows || []).map((r) => '<p class="ex-row"><em>' + r[0] + '</em>' + r[1] + '</p>').join('') +
          '</div>';
      }

      return '<div class="card sec">' + head +
        (sec.intro ? '<p class="sec-text">' + sec.intro + '</p>' : '') +
        (sec.body ? '<p class="sec-text">' + sec.body + '</p>' : '') +
        (sec.items ? '<ol class="sec-list">' + sec.items.map((i) => '<li>' + i + '</li>').join('') + '</ol>' : '') +
        '</div>';
    }).join('');

    const tips = data.tips;
    const box = $('#learnTips');
    if (tips) {
      box.hidden = false;
      box.innerHTML =
        '<div class="sec-head"><h3>' + tips.title + '</h3>' +
        '<span class="chip">' + (tips.tag || '提示') + '</span></div>' +
        '<ol class="sec-list">' + tips.items.map((i) => '<li>' + i + '</li>').join('') + '</ol>';
    } else {
      box.hidden = true;
      box.innerHTML = '';
    }
  }

  function setLevelTab(tab) {
    levelTab = tab;
    $('#panel-learn').hidden = tab !== 'learn';
    $('#panel-quiz').hidden = tab !== 'quiz';

    if (tab === 'quiz') {
      refreshQuiz();
      if (quiz && quiz.id === levelId && !quiz.finished && !quiz.locked && !quiz.timer) {
        resumeTimer();
      }
    } else {
      pauseTimer();
    }
    window.scrollTo(0, 0);
  }

  /* ---------- 闯关 ---------- */
  function refreshQuiz() {
    const mine = quiz && quiz.id === levelId;
    const running = !!(mine && !quiz.finished);
    const done = !!(mine && quiz.finished);

    $('#quizIdle').hidden = running || done;
    $('#quizRun').hidden = !running;
    $('#quizDone').hidden = !done;

    if (running && !quiz.rendered) renderQ();
    if (done) renderResult();
  }

  function startQuiz() {
    const L = LEVELS.find((x) => x.id === levelId);
    quiz = {
      id: levelId,
      L,
      qs: Array.from({ length: 10 }, () => L.gen()),
      i: 0,
      right: 0,
      answered: 0,
      picks: [],
      ms: 0,
      accMs: 0,
      t0: 0,
      locked: false,
      finished: false,
      rendered: false,
      timer: 0,
      nextTimer: 0,
      guardUntil: 0
    };
    setLevelTab('quiz');
  }

  function resumeTimer() {
    clearInterval(quiz.timer);
    quiz.t0 = performance.now();
    const tick = () => {
      const qMs = quiz.accMs + performance.now() - quiz.t0;
      $('#tTime').textContent = '本题 ' + (qMs / 1000).toFixed(1) + 's';
      $('#tTotal').textContent = '总 ' + mmss(quiz.ms + qMs);
    };
    tick();
    quiz.timer = setInterval(tick, 100);
  }

  function pauseTimer() {
    if (!quiz) return;
    if (quiz.nextTimer) { clearTimeout(quiz.nextTimer); quiz.nextTimer = 0; }
    if (quiz.finished || !quiz.timer) return;
    quiz.accMs += performance.now() - quiz.t0;
    clearInterval(quiz.timer);
    quiz.timer = 0;
  }

  function renderQ() {
    const q = quiz.qs[quiz.i];
    quiz.rendered = true;
    quiz.accMs = 0;
    quiz.locked = false;
    if (quiz.nextTimer) { clearTimeout(quiz.nextTimer); quiz.nextTimer = 0; }

    // 中文题干默认收起，点「提示」才展开，先看式子自己想
    const title = $('#tTitle');
    title.textContent = q.title;
    title.hidden = true;
    $('#tHintBtn').classList.remove('on');

    $('#tProg').textContent = quiz.i + 1 + ' / ' + quiz.qs.length;
    const ex = $('#tExpr');
    ex.textContent = q.expr || '';
    ex.hidden = !q.expr;
    $('#tOpts').innerHTML = q.opts
      .map((o) => '<button class="opt" data-o="' + o + '">' + o + '</button>')
      .join('');
    resumeTimer();
  }

  function answer(opt) {
    if (!quiz || quiz.locked || quiz.finished) return;
    if (performance.now() < quiz.guardUntil) return;
    quiz.locked = true;
    quiz.accMs += performance.now() - quiz.t0;
    clearInterval(quiz.timer);
    quiz.timer = 0;
    quiz.ms += quiz.accMs;
    // 停表：把两个计时器都定在交卷这一刻
    $('#tTime').textContent = '本题 ' + (quiz.accMs / 1000).toFixed(1) + 's';
    $('#tTotal').textContent = '总 ' + mmss(quiz.ms);

    const q = quiz.qs[quiz.i];
    quiz.picks[quiz.i] = String(opt);
    quiz.answered++;
    if (String(opt) === String(q.ans)) quiz.right++;

    // 只标一下「这题选了哪个」，不给对错，选中即翻页
    document.querySelectorAll('#tOpts .opt').forEach((b) => {
      b.disabled = true;
      if (b.dataset.o === String(opt)) b.classList.add('picked');
    });

    // 从这一下点击起 260ms 内的后续点击都忽略，
    // 防止连点把刚翻出来的下一题也点掉
    quiz.guardUntil = performance.now() + 260;
    quiz.nextTimer = setTimeout(() => { quiz.nextTimer = 0; next(); }, 150);
  }

  function next() {
    if (!quiz || quiz.finished) return;
    if (quiz.nextTimer) { clearTimeout(quiz.nextTimer); quiz.nextTimer = 0; }
    if (quiz.i + 1 < quiz.qs.length) {
      quiz.i++;
      renderQ();
      return;
    }
    finish();
  }

  function finish() {
    quiz.finished = true;
    const s = st(quiz.id);
    s.total += quiz.qs.length;
    s.correct += quiz.right;
    s.timeSum += quiz.ms;
    save();
    refreshQuiz();
  }

  function renderResult() {
    $('#rRate').textContent = Math.round((quiz.right / quiz.qs.length) * 100) + '%';
    $('#rRight').textContent = quiz.right + ' / ' + quiz.qs.length;
    $('#rAvg').textContent = secs(quiz.ms / quiz.qs.length);
    $('#rTotal').textContent = mmss(quiz.ms);

    $('#qGrid').innerHTML = quiz.qs.map((q, i) => {
      const ok = quiz.picks[i] === String(q.ans);
      return '<button class="qno ' + (ok ? 'ok' : 'no') + '" data-rev="' + i + '">' +
        (i + 1) + '</button>';
    }).join('');
  }

  function openReview(i) {
    if (!quiz || !quiz.qs[i]) return;
    const q = quiz.qs[i];
    const mine = quiz.picks[i] || '未作答';
    const ok = mine === String(q.ans);

    $('#rvNo').textContent = '第 ' + (i + 1) + ' 题';
    $('#rvExpr').textContent = q.expr || '';
    $('#rvExpr').hidden = !q.expr;
    $('#rvTitle').textContent = q.title;
    $('#rvMine').innerHTML = '<span>你的答案</span><b class="' + (ok ? 'ok' : 'no') + '">' + mine + '</b>';
    $('#rvRight').innerHTML = '<span>正确答案</span><b class="ok">' + q.ans + '</b>';
    $('#rvTip').textContent = q.tip;
    $('#review').hidden = false;
  }

  /* ---------- 统计页 ---------- */
  function renderStat() {
    let total = 0, correct = 0, tsum = 0;
    const rows = LEVELS.map((L) => {
      const s = st(L.id);
      total += s.total; correct += s.correct; tsum += s.timeSum;
      const w = s.total ? Math.max(4, Math.round((s.correct / s.total) * 100)) : 0;
      return (
        '<div class="srow">' +
          '<div class="srow-top"><span>' + L.emoji + ' ' + L.name +
            '</span><b>' + (s.total ? pct(s.correct, s.total) : '未练') + '</b></div>' +
          '<div class="sbar"><i style="width:' + w + '%;background:' + L.color + '"></i></div>' +
          '<div class="srow-sub">' + s.total + ' 题 · 平均 ' + (s.total ? secs(s.timeSum / s.total) : '—') + '</div>' +
        '</div>'
      );
    }).join('');
    $('#statList').innerHTML = rows;
    $('#statSum').textContent =
      '累计 ' + total + ' 题 · 综合正确率 ' + pct(correct, total) +
      ' · 平均每题 ' + (total ? secs(tsum / total) : '—');
  }

  /* ---------- 占位页 ---------- */
  function renderSoon(e) {
    $('#soonIcon').textContent = e.icon || '📘';
    $('#soonTitle').textContent = e.title || '敬请期待';
  }

  /* ---------- 事件 ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-open],[data-clear],[data-act],[data-mod],[data-tab],[data-rev],.opt,#btnBack');
    if (!t) return;

    if (t.id === 'btnBack') {
      if (curIdx > 0) history.back();
      return;
    }
    if (t.dataset.rev !== undefined) { openReview(Number(t.dataset.rev)); return; }
    if (t.dataset.act === 'revclose') { $('#review').hidden = true; return; }
    if (t.dataset.tab) { switchTab(t.dataset.tab); return; }
    if (t.classList.contains('opt')) { answer(t.dataset.o); return; }

    if (t.dataset.mod) {
      const m = MODULES.find((x) => x.id === t.dataset.mod);
      if (!m) return;
      if (m.ready) go({ v: 'mod' });
      else go({ v: 'soon', title: m.name, icon: m.ch });
      return;
    }
    if (t.dataset.open) { go({ v: 'level', id: t.dataset.open, tab: 'learn' }); return; }
    if (t.dataset.clear) {
      const id = t.dataset.clear;
      const L = LEVELS.find((x) => x.id === id);
      if (confirm('清空【' + L.name + '】的历史统计？')) {
        delete store.levels[id];
        save();
        renderMod();
      }
      return;
    }
    if (t.dataset.act === 'learn-first') { go({ v: 'level', id: LEVELS[0].id, tab: 'learn' }); return; }
    if (t.dataset.act === 'quiz-10') {
      go({ v: 'level', id: lastPlayed() || LEVELS[0].id, tab: 'quiz', auto: true });
      return;
    }
    if (t.dataset.act === 'stats') { go({ v: 'stat' }); return; }
    if (t.dataset.act === 'tolearn') { setLevelTab('learn'); return; }
  });

  function lastPlayed() {
    let best = null, bestT = -1;
    LEVELS.forEach((L) => {
      const s = store.levels[L.id];
      if (s && s.total > bestT) { bestT = s.total; best = L.id; }
    });
    return best;
  }

  $('#learnStart').onclick = () => startQuiz();
  $('#quizStart').onclick = () => startQuiz();
  $('#rAgain').onclick = () => startQuiz();
  $('#tHintBtn').onclick = () => {
    const el = $('#tTitle');
    el.hidden = !el.hidden;
    $('#tHintBtn').classList.toggle('on', !el.hidden);
  };
  $('#statClear').onclick = () => {
    if (confirm('清空全部关卡的统计记录？此操作不可恢复。')) {
      store.levels = {};
      save();
      renderStat();
      renderMod();
      renderHome();
    }
  };

  /* ---------- 启动 ---------- */
  paintEntry(stack[0]);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();
