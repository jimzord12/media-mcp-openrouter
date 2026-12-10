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
    const base = document.querySelector('script[src$="jz-quiz.js"]').src.replace(/jz-quiz\.js$/, '');
    const quiz = await (await fetch(base + box.dataset.src)).json();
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

  function run() {
    document.querySelectorAll('.jz-quiz').forEach(mount);
    if (window.mermaid) {
      const dark = document.documentElement.dataset.theme === 'dark';
      mermaid.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'default' });
      mermaid.run({ querySelector: 'pre.mermaid' });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

// Tap a diagram to open it full screen, scrollable; tap again to close.
(function () {
  var st = document.createElement('style');
  st.textContent = '.mermaid{cursor:zoom-in}.mermaid.zoom{position:fixed;inset:0;z-index:9999;background:var(--bg,var(--sl-color-bg,#fff));overflow:auto;padding:16px;cursor:zoom-out;margin:0!important}.mermaid.zoom svg{max-width:none!important;width:max(100%,900px)!important;height:auto}';
  document.head.appendChild(st);
  document.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('.mermaid');
    if (m) m.classList.toggle('zoom');
  });
})();
