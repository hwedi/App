/* ==========================================================================
   Grade 5 Maths Companion — app.js
   Vanilla JS, no build step. All state lives in localStorage.
   Sections: Store · Nav · Prep Tracker · Curriculum · Builder · Timer ·
   Checklist · Boot
   ========================================================================== */

/* ---------------------------- Store helpers ---------------------------- */
const Store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 1800);
}

function esc(s) {
  return (s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

/* ------------------------------- Nav ------------------------------------ */
const VIEW_META = {
  prep: { title: 'Prep Tracker', sub: "This week's plan" },
  curriculum: { title: 'Curriculum Reference', sub: 'Operations & Algebraic Thinking' },
  builder: { title: 'Lesson Plan Builder', sub: 'Starter → Main body → Plenary' },
  timer: { title: 'Live Lesson Timer', sub: 'Glance & go' },
  checklist: { title: 'Planning Checklist', sub: 'Before you teach it' }
};

function showView(name) {
  Object.keys(VIEW_META).forEach(v => {
    document.getElementById('view-' + v).hidden = (v !== name);
  });
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.setAttribute('aria-selected', btn.dataset.view === name ? 'true' : 'false');
  });
  document.getElementById('header-title').textContent = VIEW_META[name].title;
  document.getElementById('header-sub').textContent = VIEW_META[name].sub;
  if (name === 'timer') Timer.render();
}

document.getElementById('bottom-nav').addEventListener('click', e => {
  const btn = e.target.closest('.nav-btn');
  if (btn) showView(btn.dataset.view);
});

/* ==========================================================================
   1. PREP TRACKER
   ========================================================================== */
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

function blankDay() {
  return {
    rest: false,
    am: { text: '', done: false },
    pm: { text: '', done: false }
  };
}
function blankWeek() {
  const days = {};
  DAY_NAMES.forEach(d => days[d] = blankDay());
  return { start: '', end: '', days };
}

const Prep = {
  data() { return Store.get('mc_prep', { current: blankWeek(), history: [] }); },
  save(d) { Store.set('mc_prep', d); },

  progress(week) {
    let total = 0, done = 0;
    DAY_NAMES.forEach(d => {
      const day = week.days[d];
      if (day.rest) return;
      total += 2;
      if (day.am.done) done++;
      if (day.pm.done) done++;
    });
    return { done, total };
  },

  render() {
    const root = document.getElementById('prep-root');
    const data = this.data();
    const week = data.current;
    const { done, total } = this.progress(week);
    const pct = total ? Math.round((done / total) * 100) : 0;
    const rangeLabel = (week.start && week.end)
      ? `${week.start} → ${week.end}`
      : 'No dates set for this week';

    root.innerHTML = `
      <div class="card">
        <div class="week-meta">
          <div>
            <label for="week-start">Week start</label>
            <input type="date" id="week-start" value="${esc(week.start)}">
          </div>
          <div>
            <label for="week-end">Week end</label>
            <input type="date" id="week-end" value="${esc(week.end)}">
          </div>
        </div>
        <div class="progress-label">${rangeLabel} · ${done}/${total} blocks done</div>
        <div class="progress-bar"><div style="width:${pct}%"></div></div>
        <div class="btn-row" style="margin-top:10px;">
          <button class="btn btn-primary" id="btn-new-week">Start new week</button>
        </div>
      </div>

      <div class="section-label">This week</div>
      ${DAY_NAMES.map(d => this.dayCardHtml(d, week.days[d])).join('')}
    `;

    document.getElementById('week-start').addEventListener('change', e => {
      const d = this.data(); d.current.start = e.target.value; this.save(d);
    });
    document.getElementById('week-end').addEventListener('change', e => {
      const d = this.data(); d.current.end = e.target.value; this.save(d);
    });
    document.getElementById('btn-new-week').addEventListener('click', () => this.startNewWeek());

    root.querySelectorAll('[data-rest-toggle]').forEach(el => {
      el.addEventListener('change', e => {
        const d = this.data();
        d.current.days[el.dataset.restToggle].rest = e.target.checked;
        this.save(d);
        this.render();
      });
    });
    root.querySelectorAll('[data-block-text]').forEach(el => {
      el.addEventListener('input', e => {
        const [day, slot] = el.dataset.blockText.split('|');
        const d = this.data();
        d.current.days[day][slot].text = e.target.value;
        this.save(d);
      });
    });
    root.querySelectorAll('[data-block-done]').forEach(el => {
      el.addEventListener('change', e => {
        const [day, slot] = el.dataset.blockDone.split('|');
        const d = this.data();
        d.current.days[day][slot].done = e.target.checked;
        this.save(d);
        this.render();
      });
    });
  },

  dayCardHtml(dayName, day) {
    const block = (slot, label, hint) => `
      <div class="block">
        <div class="block-head">
          <span class="block-tag">${label} <span style="font-weight:400;">· ${hint}</span></span>
        </div>
        <textarea placeholder="What are you doing?" data-block-text="${dayName}|${slot}" ${day.rest ? 'disabled' : ''}>${esc(day[slot].text)}</textarea>
        <div class="check-row" style="margin-top:6px;">
          <input type="checkbox" id="${dayName}-${slot}-done" data-block-done="${dayName}|${slot}" ${day[slot].done ? 'checked' : ''} ${day.rest ? 'disabled' : ''}>
          <label for="${dayName}-${slot}-done">Done</label>
        </div>
      </div>`;
    return `
      <div class="card day-card ${day.rest ? 'is-rest' : ''}">
        <div class="day-card-head">
          <h3>${dayName}</h3>
          <label class="rest-toggle">
            <input type="checkbox" data-rest-toggle="${dayName}" ${day.rest ? 'checked' : ''}>
            Rest day
          </label>
        </div>
        ${block('am', 'AM', '~60 min · draft/create')}
        ${block('pm', 'PM', '~90 min · assemble/edit')}
      </div>`;
  },

  startNewWeek() {
    const d = this.data();
    const hasContent = DAY_NAMES.some(n => d.current.days[n].am.text || d.current.days[n].pm.text);
    const carry = hasContent ? confirm("Carry over this week's text into the new week? (Cancel = start blank)") : false;
    if (hasContent) {
      d.history.unshift(d.current);
      d.history = d.history.slice(0, 26);
    }
    const nextWeek = blankWeek();
    if (carry) {
      DAY_NAMES.forEach(n => {
        nextWeek.days[n].rest = d.current.days[n].rest;
        nextWeek.days[n].am.text = d.current.days[n].am.text;
        nextWeek.days[n].pm.text = d.current.days[n].pm.text;
      });
    }
    d.current = nextWeek;
    this.save(d);
    this.render();
    toast('New week started');
  }
};

/* ==========================================================================
   2. CURRICULUM REFERENCE
   ========================================================================== */
const Curriculum = {
  ui: { unit: 'all', standard: 'all', expanded: null, adding: false },

  data() {
    let items = Store.get('mc_curriculum', null);
    if (!items) {
      items = CURRICULUM_SEED.map(o => ({ id: uid(), ...o }));
      Store.set('mc_curriculum', items);
    }
    return items;
  },
  save(items) { Store.set('mc_curriculum', items); },

  render() {
    const root = document.getElementById('curriculum-root');
    const items = this.data();
    const units = [...new Set(items.map(i => i.unit))];
    const standardsForUnit = [...new Set(items
      .filter(i => this.ui.unit === 'all' || i.unit === this.ui.unit)
      .map(i => i.standard))];

    const filtered = items.filter(i =>
      (this.ui.unit === 'all' || i.unit === this.ui.unit) &&
      (this.ui.standard === 'all' || i.standard === this.ui.standard)
    );

    root.innerHTML = `
      <div class="filter-row">
        <select id="filter-unit">
          <option value="all">All units</option>
          ${units.map(u => `<option value="${esc(u)}" ${this.ui.unit === u ? 'selected' : ''}>${esc(u)}</option>`).join('')}
        </select>
        <select id="filter-standard">
          <option value="all">All standards</option>
          ${standardsForUnit.map(s => `<option value="${esc(s)}" ${this.ui.standard === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
        </select>
      </div>
      <button class="btn btn-block" id="btn-add-objective">${this.ui.adding ? 'Cancel' : '+ Add objective'}</button>
      ${this.ui.adding ? this.addFormHtml() : ''}
      <div class="section-label">${filtered.length} objective${filtered.length === 1 ? '' : 's'}</div>
      ${filtered.length ? filtered.map(o => this.cardHtml(o)).join('') : `
        <div class="empty-state"><span class="empty-icon">📘</span>No objectives match this filter.</div>`}
    `;

    document.getElementById('filter-unit').addEventListener('change', e => {
      this.ui.unit = e.target.value; this.ui.standard = 'all'; this.render();
    });
    document.getElementById('filter-standard').addEventListener('change', e => {
      this.ui.standard = e.target.value; this.render();
    });
    document.getElementById('btn-add-objective').addEventListener('click', () => {
      this.ui.adding = !this.ui.adding; this.render();
    });
    const form = document.getElementById('add-objective-form');
    if (form) form.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(form);
      const obj = {
        id: uid(),
        unit: fd.get('unit').trim(),
        standard: fd.get('standard').trim(),
        objective: fd.get('objective').trim(),
        concept: fd.get('concept').trim(),
        prerequisite: fd.get('prerequisite').trim(),
        misconception: fd.get('misconception').trim(),
        why: fd.get('why').trim()
      };
      if (!obj.objective) { toast('Give it an objective title'); return; }
      const items = this.data();
      items.push(obj);
      this.save(items);
      this.ui.adding = false;
      this.render();
      toast('Objective added');
    });
    root.querySelectorAll('[data-expand]').forEach(el => {
      el.addEventListener('click', () => {
        this.ui.expanded = (this.ui.expanded === el.dataset.expand) ? null : el.dataset.expand;
        this.render();
      });
    });
  },

  addFormHtml() {
    return `
      <form id="add-objective-form" class="card">
        <label for="f-unit">Unit</label>
        <input type="text" name="unit" id="f-unit" placeholder="e.g. Fractions" required>
        <label for="f-standard">Standard code</label>
        <input type="text" name="standard" id="f-standard" placeholder="e.g. 5.NF.A.1">
        <label for="f-objective">Objective</label>
        <input type="text" name="objective" id="f-objective" placeholder="What can they do?" required>
        <label for="f-concept">Concept</label>
        <textarea name="concept" id="f-concept" placeholder="The underlying idea"></textarea>
        <label for="f-prereq">Prerequisite</label>
        <input type="text" name="prerequisite" id="f-prereq">
        <label for="f-misc">Common misconception</label>
        <textarea name="misconception" id="f-misc"></textarea>
        <label for="f-why">Why it happens</label>
        <textarea name="why" id="f-why"></textarea>
        <button type="submit" class="btn btn-primary btn-block" style="margin-top:12px;">Save objective</button>
      </form>`;
  },

  cardHtml(o) {
    const open = this.ui.expanded === o.id;
    return `
      <div class="card obj-card" data-expand="${o.id}">
        <div class="obj-card-top">
          <h3>${esc(o.objective)}</h3>
          <span class="std">${esc(o.standard)}</span>
        </div>
        <span class="pill">${esc(o.unit)}</span>
        <dl class="obj-detail" ${open ? '' : 'hidden'}>
          <div><dt>Concept</dt><dd>${esc(o.concept)}</dd></div>
          <div><dt>Prerequisite</dt><dd>${esc(o.prerequisite)}</dd></div>
          <div><dt>Common misconception</dt><dd>${esc(o.misconception)}</dd></div>
          <div><dt>Why it happens</dt><dd>${esc(o.why)}</dd></div>
        </dl>
      </div>`;
  }
};

/* ==========================================================================
   3. LESSON PLAN BUILDER
   ========================================================================== */
const STAGES = [
  { key: 'starter', label: 'Starter (Retrieval)', defaultMin: 6, hint: 'Questions pulled from a PRIOR lesson, not today\u2019s.' },
  { key: 'transition', label: 'Transition', defaultMin: 1, hint: 'One line bridging starter to today.' },
  { key: 'explain', label: 'Explanation + Modelling — "I Do"', defaultMin: 9, hint: 'Explain script and a worked example.' },
  { key: 'guided', label: 'Guided Practice — "We Do"', defaultMin: 9, hint: 'Practice items and cold-call prompts.' },
  { key: 'hinge', label: 'Hinge Question', defaultMin: 2, hint: 'Tag each wrong answer with the misconception it diagnoses.' },
  { key: 'independent', label: 'Independent Practice — "You Do"', defaultMin: 13, hint: 'Support scaffold + Challenge extension — same objective, not easier/harder.' },
  { key: 'reflection', label: 'Reflection', defaultMin: 4, hint: 'Turn & Talk or self-reflection prompt.' },
  { key: 'plenary', label: 'Plenary', defaultMin: 6, hint: 'Exit ticket tied to the learning intention.' }
];
const TARGET_MINUTES = 50;

function blankPlan() {
  const stages = {};
  STAGES.forEach(s => {
    stages[s.key] = { min: s.defaultMin };
    if (s.key === 'starter') Object.assign(stages[s.key], { questions: '', answers: '' });
    if (s.key === 'transition') Object.assign(stages[s.key], { bridge: '' });
    if (s.key === 'explain') Object.assign(stages[s.key], { script: '', worked: '' });
    if (s.key === 'guided') Object.assign(stages[s.key], { items: '', coldcall: '' });
    if (s.key === 'hinge') Object.assign(stages[s.key], { question: '', options: [
      { text: '', misconception: '', reteach: false },
      { text: '', misconception: '', reteach: false }
    ] });
    if (s.key === 'independent') Object.assign(stages[s.key], { support: '', challenge: '' });
    if (s.key === 'reflection') Object.assign(stages[s.key], { prompt: '' });
    if (s.key === 'plenary') Object.assign(stages[s.key], { exitTicket: '' });
  });
  return {
    id: uid(),
    title: '',
    objectiveId: '',
    learningIntention: '',
    createdAt: new Date().toISOString(),
    stages
  };
}

const Builder = {
  ui: { mode: 'list', planId: null, draft: null },

  data() { return Store.get('mc_plans', []); },
  save(plans) { Store.set('mc_plans', plans); },

  totalMinutes(plan) {
    return STAGES.reduce((sum, s) => sum + (Number(plan.stages[s.key].min) || 0), 0);
  },

  render() {
    const root = document.getElementById('builder-root');
    if (this.ui.mode === 'edit') { root.innerHTML = this.editHtml(this.ui.draft); this.bindEdit(); return; }
    const plans = this.data();
    root.innerHTML = `
      <button class="btn btn-primary btn-block" id="btn-new-plan">+ New lesson plan</button>
      <div class="section-label">Saved plans</div>
      ${plans.length ? plans.map(p => this.listItemHtml(p)).join('') : `
        <div class="empty-state"><span class="empty-icon">📝</span>No plans yet — build your first one above.</div>`}
    `;
    document.getElementById('btn-new-plan').addEventListener('click', () => {
      this.ui.mode = 'edit'; this.ui.draft = blankPlan(); this.render();
    });
    root.querySelectorAll('[data-edit]').forEach(el => el.addEventListener('click', () => {
      const p = plans.find(x => x.id === el.dataset.edit);
      this.ui.mode = 'edit'; this.ui.draft = JSON.parse(JSON.stringify(p)); this.render();
    }));
    root.querySelectorAll('[data-dup]').forEach(el => el.addEventListener('click', () => {
      const p = plans.find(x => x.id === el.dataset.dup);
      const copy = JSON.parse(JSON.stringify(p));
      copy.id = uid(); copy.title = (copy.title || 'Untitled') + ' (copy)'; copy.createdAt = new Date().toISOString();
      const all = this.data(); all.unshift(copy); this.save(all); this.render(); toast('Plan duplicated');
    }));
    root.querySelectorAll('[data-del]').forEach(el => el.addEventListener('click', () => {
      if (!confirm('Delete this plan?')) return;
      this.save(this.data().filter(x => x.id !== el.dataset.del));
      this.render(); toast('Plan deleted');
    }));
    root.querySelectorAll('[data-teach]').forEach(el => el.addEventListener('click', () => {
      Store.set('mc_timer_state', { planId: el.dataset.teach, stageIndex: 0, remainingSeconds: null, running: false, cued: false });
      showView('timer');
    }));
  },

  listItemHtml(p) {
    const mins = this.totalMinutes(p);
    return `
      <div class="card plan-list-item">
        <div>
          <h3>${esc(p.title || 'Untitled plan')}</h3>
          <div class="meta">${mins} min ${mins !== TARGET_MINUTES ? '⚠️' : '✓'} · ${new Date(p.createdAt).toLocaleDateString()}</div>
        </div>
        <div class="btn-row">
          <button class="btn btn-sm btn-good" data-teach="${p.id}">Teach</button>
          <button class="btn btn-sm" data-edit="${p.id}">Edit</button>
          <button class="btn btn-sm" data-dup="${p.id}">Duplicate</button>
          <button class="btn btn-sm btn-warn" data-del="${p.id}">Delete</button>
        </div>
      </div>`;
  },

  editHtml(plan) {
    const total = this.totalMinutes(plan);
    const objectives = Curriculum.data();
    return `
      <div class="min-total-bar ${total === TARGET_MINUTES ? 'ok' : 'bad'}">
        <span>Total time</span>
        <strong>${total} / ${TARGET_MINUTES} min</strong>
      </div>
      <div class="card">
        <label for="p-title">Plan title</label>
        <input type="text" id="p-title" value="${esc(plan.title)}" placeholder="e.g. Order of operations — Day 1">
        <label for="p-objective">Pull learning intention from Curriculum Reference</label>
        <select id="p-objective">
          <option value="">— none —</option>
          ${objectives.map(o => `<option value="${o.id}" ${plan.objectiveId === o.id ? 'selected' : ''}>${esc(o.standard)} · ${esc(o.objective)}</option>`).join('')}
        </select>
        <label for="p-intention">Learning intention</label>
        <textarea id="p-intention" placeholder="Today I can...">${esc(plan.learningIntention)}</textarea>
      </div>
      ${STAGES.map(s => this.stageHtml(plan, s)).join('')}
      <div class="btn-row" style="margin-top:6px;">
        <button class="btn btn-primary btn-block" id="btn-save-plan">Save plan</button>
        <button class="btn btn-block" id="btn-cancel-plan">Cancel</button>
      </div>
    `;
  },

  stageHtml(plan, s) {
    const st = plan.stages[s.key];
    let fields = '';
    if (s.key === 'starter') fields = `
        <label>Questions (from a prior lesson)</label><textarea data-f="questions">${esc(st.questions)}</textarea>
        <label>Answers</label><textarea data-f="answers">${esc(st.answers)}</textarea>`;
    else if (s.key === 'transition') fields = `
        <label>Bridge line</label><input type="text" data-f="bridge" value="${esc(st.bridge)}">`;
    else if (s.key === 'explain') fields = `
        <label>Explain script</label><textarea data-f="script">${esc(st.script)}</textarea>
        <label>Worked example</label><textarea data-f="worked">${esc(st.worked)}</textarea>`;
    else if (s.key === 'guided') fields = `
        <label>Practice items</label><textarea data-f="items">${esc(st.items)}</textarea>
        <label>Cold-call prompts</label><textarea data-f="coldcall">${esc(st.coldcall)}</textarea>`;
    else if (s.key === 'independent') fields = `
        <label>Support scaffold</label><textarea data-f="support">${esc(st.support)}</textarea>
        <label>Challenge extension (same objective)</label><textarea data-f="challenge">${esc(st.challenge)}</textarea>`;
    else if (s.key === 'reflection') fields = `
        <label>Turn & Talk / self-reflection prompt</label><textarea data-f="prompt">${esc(st.prompt)}</textarea>`;
    else if (s.key === 'plenary') fields = `
        <label>Exit ticket</label><textarea data-f="exitTicket">${esc(st.exitTicket)}</textarea>`;
    else if (s.key === 'hinge') fields = `
        <label>Hinge question</label><textarea data-f="question">${esc(st.question)}</textarea>
        <button type="button" class="btn btn-sm" id="btn-suggest-misconception">Suggest misconception from objective</button>
        <label style="margin-top:12px;">Answer options</label>
        <div id="hinge-options">
          ${st.options.map((o, i) => `
            <div class="hinge-option-row" data-opt-row="${i}">
              <div class="hinge-fields">
                <input type="text" placeholder="Answer option text" data-opt="text|${i}" value="${esc(o.text)}">
                <input type="text" placeholder="Misconception it diagnoses" data-opt="misconception|${i}" value="${esc(o.misconception)}">
                <label class="rest-toggle" style="margin:2px 0 0;">
                  <input type="checkbox" data-opt="reteach|${i}" ${o.reteach ? 'checked' : ''}> Below reteach threshold
                </label>
              </div>
              <button type="button" class="btn btn-sm btn-warn" data-opt-remove="${i}">✕</button>
            </div>`).join('')}
        </div>
        <button type="button" class="btn btn-sm" id="btn-add-option">+ Add option</button>`;

    return `
      <div class="card stage-block">
        <div class="stage-head">
          <h3>${esc(s.label)}</h3>
          <div class="stage-min">
            <input type="number" min="0" data-stage-min="${s.key}" value="${st.min}"><span>min</span>
          </div>
        </div>
        <div class="stage-hint">${esc(s.hint)}</div>
        <div data-stage-fields="${s.key}">${fields}</div>
      </div>`;
  },

  bindEdit() {
    const root = document.getElementById('builder-root');
    const plan = this.ui.draft;

    document.getElementById('p-title').addEventListener('input', e => plan.title = e.target.value);
    document.getElementById('p-intention').addEventListener('input', e => plan.learningIntention = e.target.value);
    document.getElementById('p-objective').addEventListener('change', e => {
      plan.objectiveId = e.target.value;
      const obj = Curriculum.data().find(o => o.id === e.target.value);
      if (obj) {
        plan.learningIntention = obj.objective;
        plan.stages.hinge.question = plan.stages.hinge.question || `Which of these makes the mistake: "${obj.misconception}"?`;
        this.render();
        toast('Learning intention pulled in');
      }
    });

    root.querySelectorAll('[data-stage-min]').forEach(el => el.addEventListener('input', e => {
      plan.stages[el.dataset.stageMin].min = Number(e.target.value) || 0;
      root.querySelector('.min-total-bar').outerHTML = `
        <div class="min-total-bar ${this.totalMinutes(plan) === TARGET_MINUTES ? 'ok' : 'bad'}">
          <span>Total time</span><strong>${this.totalMinutes(plan)} / ${TARGET_MINUTES} min</strong>
        </div>`;
    }));

    root.querySelectorAll('[data-f]').forEach(el => el.addEventListener('input', e => {
      const stageKey = el.closest('[data-stage-fields]').dataset.stageFields;
      plan.stages[stageKey][el.dataset.f] = e.target.value;
    }));

    const optInputs = () => root.querySelectorAll('[data-opt]');
    optInputs().forEach(el => el.addEventListener('input', e => {
      const [field, idx] = el.dataset.opt.split('|');
      const opt = plan.stages.hinge.options[Number(idx)];
      opt[field] = (el.type === 'checkbox') ? el.checked : e.target.value;
    }));
    root.querySelectorAll('[data-opt-remove]').forEach(el => el.addEventListener('click', () => {
      plan.stages.hinge.options.splice(Number(el.dataset.optRemove), 1);
      this.render();
    }));
    const addOptBtn = document.getElementById('btn-add-option');
    if (addOptBtn) addOptBtn.addEventListener('click', () => {
      plan.stages.hinge.options.push({ text: '', misconception: '', reteach: false });
      this.render();
    });
    const suggestBtn = document.getElementById('btn-suggest-misconception');
    if (suggestBtn) suggestBtn.addEventListener('click', () => {
      const obj = Curriculum.data().find(o => o.id === plan.objectiveId);
      if (!obj) { toast('Pick an objective above first'); return; }
      if (!plan.stages.hinge.options.length) plan.stages.hinge.options.push({ text: '', misconception: '', reteach: false });
      plan.stages.hinge.options[0].misconception = obj.misconception;
      this.render();
    });

    document.getElementById('btn-save-plan').addEventListener('click', () => {
      if (!plan.title.trim()) { toast('Give the plan a title'); return; }
      const plans = this.data();
      const idx = plans.findIndex(p => p.id === plan.id);
      if (idx >= 0) plans[idx] = plan; else plans.unshift(plan);
      this.save(plans);
      this.ui.mode = 'list';
      this.render();
      toast('Plan saved');
    });
    document.getElementById('btn-cancel-plan').addEventListener('click', () => {
      this.ui.mode = 'list'; this.render();
    });
  }
};

/* ==========================================================================
   4. LIVE LESSON TIMER
   ========================================================================== */
const Timer = {
  interval: null,

  state() { return Store.get('mc_timer_state', null); },
  setState(s) { Store.set('mc_timer_state', s); },

  render() {
    const root = document.getElementById('timer-root');
    const st = this.state();
    clearInterval(this.interval);

    if (!st || !st.planId) { this.renderPicker(root); return; }
    const plan = Builder.data().find(p => p.id === st.planId);
    if (!plan) { this.renderPicker(root); return; }

    const stage = STAGES[st.stageIndex];
    if (st.remainingSeconds === null || st.remainingSeconds === undefined) {
      st.remainingSeconds = plan.stages[stage.key].min * 60;
      st.cued = false;
      this.setState(st);
    }

    const isHinge = stage.key === 'hinge';
    const hingeData = plan.stages.hinge;
    const overtime = st.remainingSeconds < 0;
    const displaySecs = Math.abs(st.remainingSeconds);
    const mm = String(Math.floor(displaySecs / 60)).padStart(2, '0');
    const ss = String(displaySecs % 60).padStart(2, '0');
    const stageTotal = plan.stages[stage.key].min * 60 || 1;
    const pct = Math.max(0, Math.min(100, ((stageTotal - st.remainingSeconds) / stageTotal) * 100));

    root.innerHTML = `
      <div class="card" style="margin-bottom:10px;">
        <div class="meta" style="font-size:0.8rem; color:var(--ink-muted);">${esc(plan.title)} · stage ${st.stageIndex + 1} of ${STAGES.length}</div>
      </div>
      <div class="timer-screen">
        <div class="timer-stage-name">${esc(stage.label)}</div>
        <div class="timer-clock ${overtime ? 'low' : ''}">${overtime ? '+' : ''}${mm}:${ss}</div>
        <div class="progress-bar timer-progress"><div style="width:${pct}%; background:${overtime ? 'var(--warn)' : 'var(--good)'};"></div></div>
        <div class="timer-controls">
          <button class="btn" id="t-prev" ${st.stageIndex === 0 ? 'disabled' : ''}>◀ Prev</button>
          <button class="btn ${st.running ? 'btn-warn' : 'btn-good'}" id="t-toggle">${st.running ? 'Pause' : 'Start'}</button>
          <button class="btn" id="t-reset">Reset</button>
          <button class="btn btn-primary" id="t-next" ${st.stageIndex === STAGES.length - 1 ? 'disabled' : ''}>Next ▶</button>
        </div>
        <button class="btn btn-ghost" id="t-end" style="margin-top:14px;">End lesson</button>
        ${isHinge ? `
          <div class="hinge-panel">
            <div class="card">
              <h3>Hinge question</h3>
              <p>${esc(hingeData.question) || '<em>No question written for this plan.</em>'}</p>
              ${hingeData.options.map(o => `
                <div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--line);">
                  <strong>${esc(o.text) || '(untitled option)'}</strong>
                  ${o.reteach ? '<span class="pill pill-warn">Reteach</span>' : ''}
                  <div style="font-size:0.82rem; color:var(--ink-muted); margin-top:2px;">${esc(o.misconception)}</div>
                </div>`).join('')}
            </div>
          </div>` : ''}
      </div>
    `;

    document.getElementById('t-toggle').addEventListener('click', () => this.toggleRun());
    document.getElementById('t-prev').addEventListener('click', () => this.changeStage(-1));
    document.getElementById('t-next').addEventListener('click', () => this.changeStage(1));
    document.getElementById('t-reset').addEventListener('click', () => this.resetStage());
    document.getElementById('t-end').addEventListener('click', () => {
      if (confirm('End this lesson and clear the timer?')) {
        Store.set('mc_timer_state', null);
        this.render();
      }
    });

    if (st.running) this.tick();
  },

  renderPicker(root) {
    const plans = Builder.data();
    root.innerHTML = `
      <div class="card">
        <h3>Pick a lesson to teach</h3>
        ${plans.length ? `
          <label for="t-plan-pick">Saved plans</label>
          <select id="t-plan-pick">${plans.map(p => `<option value="${p.id}">${esc(p.title || 'Untitled')}</option>`).join('')}</select>
          <button class="btn btn-primary btn-block" id="t-plan-start" style="margin-top:12px;">Start teaching</button>
        ` : `<div class="empty-state"><span class="empty-icon">⏱️</span>No saved plans yet. Build one in the Builder tab first.</div>`}
      </div>`;
    const startBtn = document.getElementById('t-plan-start');
    if (startBtn) startBtn.addEventListener('click', () => {
      const id = document.getElementById('t-plan-pick').value;
      this.setState({ planId: id, stageIndex: 0, remainingSeconds: null, running: false, cued: false });
      this.render();
    });
  },

  toggleRun() {
    const st = this.state();
    st.running = !st.running;
    this.setState(st);
    this.render();
  },

  changeStage(delta) {
    const st = this.state();
    const newIndex = st.stageIndex + delta;
    if (newIndex < 0 || newIndex >= STAGES.length) return;
    st.stageIndex = newIndex;
    st.remainingSeconds = null;
    st.running = false;
    st.cued = false;
    this.setState(st);
    this.render();
  },

  resetStage() {
    const st = this.state();
    st.remainingSeconds = null;
    st.running = false;
    st.cued = false;
    this.setState(st);
    this.render();
  },

  tick() {
    clearInterval(this.interval);
    this.interval = setInterval(() => {
      const st = this.state();
      if (!st || !st.running) { clearInterval(this.interval); return; }
      st.remainingSeconds -= 1;
      if (st.remainingSeconds === 59 && !st.cued) {
        // 1 minute remaining cue
        this.cue();
        st.cued = true;
      }
      this.setState(st);
      const clockEl = document.querySelector('.timer-clock');
      const barEl = document.querySelector('.timer-progress > div');
      if (clockEl) {
        const overtime = st.remainingSeconds < 0;
        const displaySecs = Math.abs(st.remainingSeconds);
        const mm = String(Math.floor(displaySecs / 60)).padStart(2, '0');
        const ss = String(displaySecs % 60).padStart(2, '0');
        clockEl.textContent = `${overtime ? '+' : ''}${mm}:${ss}`;
        clockEl.classList.toggle('low', overtime);
        if (barEl) barEl.style.background = overtime ? 'var(--warn)' : 'var(--good)';
      }
    }, 1000);
  },

  cue() {
    if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.4);
    } catch (e) { /* audio not available, silently skip */ }
  }
};

/* ==========================================================================
   5. CHECKLIST
   ========================================================================== */
const DEFAULT_CHECKLIST = [
  'Objective is written in plain, testable terms',
  'Assessment (exit ticket / hinge) written FIRST, before activities',
  'Starter retrieves a PRIOR lesson, not today\u2019s content',
  'Explanation includes a worked example, not just talk',
  'Guided practice has specific cold-call prompts, not "any volunteers?"',
  'Independent practice: Challenge extends the SAME objective, not a harder topic',
  'Reflection/plenary ties back to the exact learning intention',
  'Timing audit: stages sum to 50 minutes',
  'Logistics: resources, seating, and materials are ready',
  'Say it aloud once, start to finish, before teaching it'
];

const Checklist = {
  data() {
    let items = Store.get('mc_checklist', null);
    if (!items) {
      items = DEFAULT_CHECKLIST.map(text => ({ id: uid(), text, done: false }));
      Store.set('mc_checklist', items);
    }
    return items;
  },
  save(items) { Store.set('mc_checklist', items); },

  render() {
    const root = document.getElementById('checklist-root');
    const items = this.data();
    const done = items.filter(i => i.done).length;
    root.innerHTML = `
      <div class="card">
        <div class="progress-label">${done}/${items.length} checked</div>
        <div class="progress-bar"><div style="width:${items.length ? (done / items.length) * 100 : 0}%"></div></div>
        <button class="btn btn-block" id="btn-reset-checklist" style="margin-top:10px;">Reset for new plan</button>
      </div>
      <div class="card">
        ${items.map(i => `
          <div class="checklist-item ${i.done ? 'done' : ''}">
            <input type="checkbox" id="chk-${i.id}" data-chk="${i.id}" ${i.done ? 'checked' : ''}>
            <label for="chk-${i.id}">${esc(i.text)}</label>
          </div>`).join('')}
      </div>
    `;
    document.getElementById('btn-reset-checklist').addEventListener('click', () => {
      const its = this.data().map(i => ({ ...i, done: false }));
      this.save(its); this.render(); toast('Checklist reset');
    });
    root.querySelectorAll('[data-chk]').forEach(el => el.addEventListener('change', e => {
      const its = this.data();
      const it = its.find(i => i.id === el.dataset.chk);
      it.done = e.target.checked;
      this.save(its);
      this.render();
    }));
  }
};

/* ==========================================================================
   Boot
   ========================================================================== */
Prep.render();
Curriculum.render();
Builder.render();
Checklist.render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(() => { /* offline install still works without SW on first load */ });
  });
}
