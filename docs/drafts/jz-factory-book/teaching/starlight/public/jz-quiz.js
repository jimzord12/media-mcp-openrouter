// The book's own quiz component for the Starlight build. Reads the JSON made from the
// same mdbook-quiz TOML file, so both builds ask the same questions.
(function () {
  function md(t) {
    const e = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return e(t.trim())
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function mc(q, n, onDone) {
    const multi = Array.isArray(q.answer.answer);
    const right = multi ? q.answer.answer : [q.answer.answer];
    const opts = shuffle([...right, ...q.prompt.distractors]);
    const el = document.createElement('div'); el.className = 'q';
    el.innerHTML = `<div class="num">Question ${n}${multi ? ' · select every right answer' : ''}</div><p>${md(q.prompt.prompt)}</p>`;
    opts.forEach((o, i) => {
      const l = document.createElement('label'); l.className = 'opt';
      l.innerHTML = `<input type="${multi ? 'checkbox' : 'radio'}" name="${q.id}" value="${i}"><span>${md(o)}</span>`;
      el.appendChild(l);
    });
    const b = document.createElement('button'); b.textContent = 'Check'; el.appendChild(b);
    b.onclick = () => {
      const picked = [...el.querySelectorAll('input')].filter((x) => x.checked).map((x) => opts[+x.value]);
      if (!picked.length) return;
      const ok = picked.length === right.length && picked.every((p) => right.includes(p));
      el.querySelectorAll('label.opt').forEach((l, i) => {
        if (right.includes(opts[i])) l.classList.add('right');
        else if (l.querySelector('input').checked) l.classList.add('wrong');
        l.querySelector('input').disabled = true;
      });
      b.remove();
      const w = document.createElement('div'); w.className = 'why';
      w.innerHTML = `<strong>${ok ? '✅ Right.' : '❌ Not quite.'}</strong><br>${md(q.context || '')}`;
      el.appendChild(w); onDone(ok);
    };
    return el;
  }

  function long(q, n, onDone) {
    const el = document.createElement('div'); el.className = 'q';
    el.innerHTML = `<div class="num">Question ${n} · free text</div><p>${md(q.prompt.prompt)}</p><textarea placeholder="Write your answer here…"></textarea>`;
    const b = document.createElement('button'); b.textContent = 'Compare with the model answer'; el.appendChild(b);
    b.onclick = () => {
      const mine = el.querySelector('textarea').value.trim();
      if (!mine) return;
      b.remove();
      const w = document.createElement('div'); w.className = 'why';
      w.innerHTML = `${md(q.answer.answer)}<br><br><strong>What a good answer names:</strong><br>${md(q.context || '')}`;
      const c = document.createElement('button'); c.className = 'ghost'; c.textContent = '📋 Copy a check request for Claude';
      c.onclick = () => {
        const text = `Check my answer to a quiz question against the model answer. Say what I got right, what I missed, and whether I understood it. Be brief and honest.\n\nQuestion:\n${q.prompt.prompt.trim()}\n\nModel answer:\n${q.answer.answer.trim()}\n\nWhat a good answer names:\n${(q.context || '').trim()}\n\nMy answer:\n${mine}`;
        navigator.clipboard.writeText(text).then(() => { c.textContent = '✅ Copied: paste it into Claude'; });
      };
      w.appendChild(document.createElement('br')); w.appendChild(c);
      el.appendChild(w); onDone(null);
    };
    return el;
  }

  async function mount(box) {
    const quiz = await (await fetch(new URL(box.dataset.src, location.href))).json();
    const graded = quiz.questions.filter((q) => q.type === 'MultipleChoice').length;
    let done = 0, right = 0;
    box.innerHTML = `<strong>Quiz</strong> · ${quiz.questions.length} questions`;
    const score = document.createElement('div'); score.className = 'score';
    const finish = (ok) => { if (ok !== null) { done++; if (ok) right++; } score.textContent = `Score: ${right} / ${graded}${done === graded ? ' · done' : ''}`; };
    quiz.questions.forEach((q, i) => {
      const f = q.type === 'MultipleChoice' ? mc : q.type === 'ShortAnswer' ? long : null;
      if (f) box.appendChild(f(q, i + 1, finish));
    });
    box.appendChild(score); finish(null);
  }

  // Sidebar modes on wide screens, cycled by one button and remembered when storage allows:
  // full (Starlight's own), numbers (a narrow rail with the section numbers only), hidden (both sidebars gone).
  function focusButton() {
    const KEY = 'jz-sidebar';
    const MODES = ['full', 'numbers', 'hidden'];
    const NEXT_LABEL = { full: '⇤ Numbers only', numbers: '⇤ Hide sidebars', hidden: '⇥ Show sidebars' };
    const root = document.documentElement;
    const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
    const set = (v) => { try { localStorage.setItem(KEY, v); } catch (e) {} };
    // Split each sidebar label into its number ("2.4", "E.1") and the rest, so the rail can show the number alone.
    document.querySelectorAll('.sidebar-content a, .sidebar-content summary .group-label span').forEach((el) => {
      if (el.dataset.jzSplit) return;
      const text = el.textContent.trim();
      el.title = text;
      const m = text.match(/^([0-9]+(?:\.[0-9]+)*\.?|[A-Z](?:\.[0-9]+)+)\s+(.*)$/);
      const target = el.tagName === 'A' ? el : el;
      const num = m ? m[1] : (/catalogue/i.test(text) ? 'E' : 'ℹ︎');
      const rest = m ? m[2] : text;
      target.textContent = '';
      const a = document.createElement('span'); a.className = 'jz-num'; a.textContent = num;
      const b = document.createElement('span'); b.className = 'jz-rest'; b.textContent = (m ? ' ' : '') + rest;
      if (!m) a.classList.add('jz-only-rail');
      target.append(a, b);
      el.dataset.jzSplit = '1';
    });
    let mode = MODES.includes(get()) ? get() : 'full';
    const b = document.createElement('button');
    b.className = 'jz-focus-btn';
    const apply = () => {
      MODES.forEach((m) => root.classList.toggle('jz-sb-' + m, m === mode));
      b.textContent = NEXT_LABEL[mode];
    };
    b.onclick = () => { mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length]; set(mode); apply(); };
    apply();
    // In the top bar, before the theme picker: always on screen. Starlight shows that group only on wide screens,
    // the same screens that show the sidebar.
    const group = document.querySelector('header .right-group');
    if (group) group.prepend(b); else document.body.appendChild(b);
  }

  // Tap a diagram to open it full screen, in an overlay on top of everything; tap again or press Escape to close.
  function closeZoom() { document.querySelectorAll('.jz-zoom').forEach((z) => z.remove()); }
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('.jz-zoom')) { closeZoom(); return; }
    const f = e.target.closest && e.target.closest('.jz-diagram');
    if (!f) return;
    const img = [...f.querySelectorAll('img')].find((i) => i.offsetParent !== null) || f.querySelector('img');
    const z = document.createElement('div'); z.className = 'jz-zoom'; z.setAttribute('role', 'dialog');
    const big = img.cloneNode(); big.removeAttribute('class');
    const hint = document.createElement('div'); hint.className = 'jz-zoom-hint'; hint.textContent = 'Tap to close';
    z.appendChild(hint); z.appendChild(big); document.body.appendChild(z);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeZoom();
    if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('jz-diagram')) e.target.click();
  });

  function run() {
    document.querySelectorAll('.jz-quiz').forEach(mount);
    focusButton();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

