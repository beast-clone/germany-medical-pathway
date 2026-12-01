const dlg = document.getElementById('form-dialog');
const box = document.getElementById('form-content');
const closeBtn = '<button type="button" class="close" aria-label="Close registration form" onclick="document.getElementById(\'form-dialog\').close()">×</button>';
const SESSIONS = [
  'A1 German Introductory Class · Friday 27 November · 5:00–5:30 PM IST',
  'B1 German Introductory Class · Wednesday 2 December · 5:00–5:30 PM IST'
];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function choices(name, opts){
  return `<div class="choices" role="radiogroup">${opts.map(([v,l]) => `<label class="choice"><input type="radio" name="${name}" value="${esc(v)}" required><span>${l}</span></label>`).join('')}</div>`;
}

// n8n webhooks: WhatsApp verification code + registration (Google Sheet + WhatsApp confirmation)
const N8N = 'https://n8n.srv1046538.hstgr.cloud/webhook/';
const OTP_URL = N8N + 'de-web-otp';
const REG_URL = N8N + 'de-web-reg';
async function post(url, data){
  try {
    const r = await fetch(url, { method: 'POST', body: new URLSearchParams(data) });
    return await r.json();
  } catch (e) {
    return { ok: false, error: 'We could not reach our server. Please check your connection and try again.' };
  }
}
const digits10 = v => { let d = String(v || '').replace(/\D/g, ''); if (d.length === 12 && d.startsWith('91')) d = d.slice(2); if (d.length === 11 && d[0] === '0') d = d.slice(1); return d; };

function openForm(session){
  try { if (typeof fbq === 'function') fbq('track', 'InitiateCheckout', { content_name: session || 'Germany session' }); } catch (e) {}
  box.innerHTML = closeBtn + `
    <span class="eyebrow">Register for a free session</span>
    <h2 id="form-title">Save your seat.</h2>
    ${session
      ? `<p class="chosen-session">Registering for <b>${esc(session)}</b></p><input type="hidden" name="session" form="reg" value="${esc(session)}">`
      : ''}
    <form id="reg" novalidate>
      ${session ? '' : `
      <fieldset class="field">
        <legend>Which session would you like to join?</legend>
        ${choices('session', [[SESSIONS[0], '<b>A1</b> · Fri 27 Nov, 5:00 PM IST'], [SESSIONS[1], '<b>B1</b> · Wed 2 Dec, 5:00 PM IST'], ['Not sure yet', 'Not sure yet']])}
      </fieldset>`}
      <div class="row2">
        <label class="field">First name<input name="first_name" autocomplete="given-name" required></label>
        <label class="field">Last name<input name="last_name" autocomplete="family-name" required></label>
      </div>
      <label class="field">Email<input name="email" type="email" autocomplete="email" required></label>
      <div class="field phone-field">
        <label for="reg-phone">WhatsApp number</label>
        <div class="phone-row">
          <span class="cc">+91</span>
          <input id="reg-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="98765 43210" pattern="[6-9][0-9 ]{9,10}" maxlength="12" required>
          <button type="button" class="btn btn-ghost btn-sm" data-otp-send>Send code</button>
        </div>
        <div class="otp-row" hidden>
          <input data-otp-code type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit code" aria-label="WhatsApp verification code">
          <button type="button" class="btn btn-dark btn-sm" data-otp-verify>Verify</button>
        </div>
        <p class="otp-msg" role="status">We'll send a 6-digit code to this number on WhatsApp.</p>
        <input type="hidden" name="wa_token">
      </div>

      <fieldset class="field">
        <legend>What is your current stage?</legend>
        ${choices('stage', [['MBBS student','MBBS student'],['MBBS graduate','MBBS graduate']])}
      </fieldset>

      <div class="field" data-show="mbbs" hidden><span class="field-label" id="from-q" data-from-q>Where did you complete your MBBS?</span>
        <select name="mbbs_from" required>
          <option value="">Select</option>
          <option value="India">India</option>
          <option value="Outside India">Outside India (FMG / IMG)</option>
        </select>
      </div>

      <label class="field" data-show="eligible"><span>Any question for us? <span class="opt">(optional)</span></span>
        <textarea name="query" rows="3" placeholder="e.g. How long does B2 take? Can I join while working?"></textarea>
      </label>

      <label class="consent" data-show="eligible"><input type="checkbox" name="consent" required> <span>I agree to GooCampus contacting me about the Germany pathway by phone, WhatsApp and email.</span></label>

      <p class="form-error" role="alert" hidden></p>
      <button type="submit" class="btn btn-dark" id="reg-submit">Register for the session <span class="dot"></span></button>
    </form>`;

  const form = document.getElementById('reg');
  const val = n => (form.querySelector(`[name="${n}"]:checked`) || {}).value;
  const show = (key, on) => form.querySelectorAll(`[data-show="${key}"]`).forEach(el => {
    el.hidden = !on;
    el.querySelectorAll('input,textarea,select').forEach(i => { i.disabled = !on; if (!on && (i.type === 'radio' || i.type === 'checkbox')) i.checked = false; if (!on && i.tagName === 'SELECT') i.value = ''; });
  });
  function update(){
    const grad = val('stage') === 'MBBS graduate';
    const stage = val('stage');
    const from = form.querySelector('[name="mbbs_from"]').value;
    const fmg = !!stage && from === 'Outside India';
    show('mbbs', !!stage);
    form.querySelector('[data-from-q]').textContent = stage === 'MBBS student' ? 'Where are you studying MBBS?' : 'Where did you complete your MBBS?';
    show('eligible', !fmg);
    document.getElementById('reg-submit').innerHTML = (fmg ? 'Submit' : 'Register for the session') + ' <span class="dot"></span>';
  }
  form.addEventListener('change', update);
  update();

  // --- themed dropdown (replaces the browser's own select menu; the real <select> stays for the value) ---
  form.querySelectorAll('select').forEach(sel => {
    const wrap = document.createElement('div'); wrap.className = 'dd';
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel);
    sel.classList.add('dd-native'); sel.tabIndex = -1;
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dd-btn';
    const q = wrap.closest('.field') && wrap.closest('.field').querySelector('.field-label');
    if (q) { btn.setAttribute('aria-labelledby', q.id); }
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    const list = document.createElement('ul'); list.className = 'dd-list'; list.setAttribute('role', 'listbox'); list.hidden = true;
    const opts = [...sel.options].filter(o => o.value);
    list.innerHTML = opts.map((o, i) => `<li role="option" class="dd-opt" data-i="${i}" aria-selected="false"><span>${esc(o.textContent)}</span></li>`).join('');
    wrap.appendChild(btn); wrap.appendChild(list);
    let active = -1;
    const paint = () => {
      const cur = opts.findIndex(o => o.value === sel.value);
      btn.innerHTML = `<span class="${cur < 0 ? 'dd-ph' : ''}">${cur < 0 ? 'Select' : esc(opts[cur].textContent)}</span>`;
      list.querySelectorAll('.dd-opt').forEach((li, i) => { li.setAttribute('aria-selected', i === cur); li.classList.toggle('is-active', i === active); });
      btn.disabled = sel.disabled;
    };
    const open = () => { list.hidden = false; btn.setAttribute('aria-expanded', 'true'); wrap.classList.add('open'); active = Math.max(0, opts.findIndex(o => o.value === sel.value)); paint(); };
    const close = () => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); wrap.classList.remove('open'); active = -1; paint(); };
    const choose = i => { sel.value = opts[i].value; sel.dispatchEvent(new Event('change', { bubbles: true })); close(); btn.focus(); };
    btn.addEventListener('click', () => list.hidden ? open() : close());
    list.addEventListener('mousedown', e => e.preventDefault());
    list.addEventListener('click', e => { const li = e.target.closest('.dd-opt'); if (li) choose(+li.dataset.i); });
    list.addEventListener('mousemove', e => { const li = e.target.closest('.dd-opt'); if (li && +li.dataset.i !== active) { active = +li.dataset.i; paint(); } });
    btn.addEventListener('keydown', e => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        if (list.hidden) { open(); return; }
        if (e.key === 'ArrowDown') active = Math.min(opts.length - 1, active + 1);
        else if (e.key === 'ArrowUp') active = Math.max(0, active - 1);
        else { choose(active); return; }
        paint();
      } else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab') close();
    });
    btn.addEventListener('blur', () => setTimeout(() => { if (!wrap.contains(document.activeElement)) close(); }, 120));
    sel.addEventListener('change', paint);
    sel.addEventListener('invalid', () => btn.classList.add('is-invalid'));
    sel.addEventListener('change', () => btn.classList.remove('is-invalid'));
    sel.focus = () => btn.focus();          // so "please answer" errors focus the themed control
    new MutationObserver(paint).observe(sel, { attributes: true, attributeFilter: ['disabled'] });
    paint();
  });

  // --- WhatsApp verification ---
  const phone = form.querySelector('#reg-phone'), sendBtn = form.querySelector('[data-otp-send]');
  const otpRow = form.querySelector('.otp-row'), codeIn = form.querySelector('[data-otp-code]');
  const verifyBtn = form.querySelector('[data-otp-verify]'), msg = form.querySelector('.otp-msg');
  const token = form.querySelector('[name="wa_token"]');
  let timer = null;
  const say = (t, kind) => { msg.textContent = t; msg.className = 'otp-msg' + (kind ? ' is-' + kind : ''); };
  const resetOtp = () => {
    token.value = ''; otpRow.hidden = true; codeIn.value = ''; phone.readOnly = false;
    clearInterval(timer); sendBtn.disabled = false; sendBtn.textContent = 'Send code';
    form.querySelector('.phone-field').classList.remove('verified');
    say("We'll send a 6-digit code to this number on WhatsApp.");
  };
  phone.addEventListener('input', () => { if (token.value || !otpRow.hidden) resetOtp(); });
  sendBtn.addEventListener('click', async () => {
    if (token.value) { resetOtp(); phone.focus(); return; }   // "Change"
    const d = digits10(phone.value);
    if (!/^[6-9]\d{9}$/.test(d)) { say('Please enter a valid 10-digit Indian mobile number.', 'err'); phone.focus(); return; }
    sendBtn.disabled = true; sendBtn.textContent = 'Sending…'; say('');
    const res = await post(OTP_URL, { action: 'send', phone: d });
    if (res.ok) {
      otpRow.hidden = false; codeIn.focus();
      say('Code sent on WhatsApp to +91 ' + d + '. It is valid for 10 minutes.', 'ok');
      let left = 30; sendBtn.textContent = 'Resend in 30s';
      timer = setInterval(() => { left--; if (left <= 0) { clearInterval(timer); sendBtn.disabled = false; sendBtn.textContent = 'Resend code'; } else sendBtn.textContent = 'Resend in ' + left + 's'; }, 1000);
    } else {
      sendBtn.disabled = false; sendBtn.textContent = 'Send code'; say(res.error || 'Could not send the code. Please try again.', 'err');
    }
  });
  const verify = async () => {
    const code = codeIn.value.replace(/\D/g, '');
    if (code.length !== 6) { say('Please enter the 6-digit code from WhatsApp.', 'err'); codeIn.focus(); return; }
    verifyBtn.disabled = true; verifyBtn.textContent = 'Checking…';
    const res = await post(OTP_URL, { action: 'verify', phone: digits10(phone.value), code });
    verifyBtn.disabled = false; verifyBtn.textContent = 'Verify';
    if (res.ok && res.token) {
      token.value = res.token; otpRow.hidden = true; phone.readOnly = true;
      clearInterval(timer); sendBtn.disabled = false; sendBtn.textContent = 'Change';
      form.querySelector('.phone-field').classList.add('verified');
      say('✓ WhatsApp number verified', 'ok');
    } else say(res.error || 'That code did not work. Please try again.', 'err');
  };
  verifyBtn.addEventListener('click', verify);
  codeIn.addEventListener('input', () => { codeIn.value = codeIn.value.replace(/\D/g, '').slice(0, 6); if (codeIn.value.length === 6) verify(); });
  codeIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); verify(); } });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const err = form.querySelector('.form-error');
    if (!form.checkValidity()) {
      const bad = form.querySelector(':invalid:not(fieldset)');
      err.textContent = bad && bad.type === 'checkbox' ? 'Please tick the consent box to register.'
        : bad && bad.name === 'email' ? 'Please enter a valid email address.'
        : bad && bad.name === 'phone' ? 'Please enter a valid phone number.'
        : 'Please fill in all the questions.';
      err.hidden = false;
      bad && bad.focus && bad.focus();
      return;
    }
    if (!token.value) {
      err.textContent = 'Please verify your WhatsApp number: tap "Send code" and enter the code we send you.';
      err.hidden = false; (otpRow.hidden ? sendBtn : codeIn).focus(); return;
    }
    err.hidden = true;
    const fd = new FormData(form);
    const chosen = session || fd.get('session');
    const fmg = fd.get('mbbs_from') === 'Outside India';
    const submit = document.getElementById('reg-submit');
    submit.disabled = true; submit.innerHTML = 'Registering… <span class="dot"></span>';
    const res = await post(REG_URL, {
      session: chosen || '', first_name: fd.get('first_name').trim(), last_name: fd.get('last_name').trim(),
      email: fd.get('email').trim(), phone: digits10(fd.get('phone')),
      stage: fd.get('stage') || '', mbbs_from: fd.get('mbbs_from') || '', registration: '',
      query: (fd.get('query') || '').trim(), consent: fd.get('consent') ? 'yes' : '',
      wa_token: token.value, page: location.href.split('?')[0]
    });
    if (!res.ok) {
      submit.disabled = false; update();
      err.textContent = res.error || 'Something went wrong. Please try again.'; err.hidden = false;
      if (/verify/i.test(res.error || '')) resetOtp();
      return;
    }
    const first = esc(fd.get('first_name').trim());
    try { if (typeof fbq === 'function' && !fmg) fbq('track', 'Lead', { content_name: chosen || 'Germany session', content_category: 'Germany pathway' }); } catch (e) {}
    box.innerHTML = closeBtn + (fmg ? `
      <span class="eyebrow">Thank you</span>
      <h2 id="form-title">Thank you for your interest, ${first}.</h2>
      <p class="intro">This programme is currently open only to medical students and doctors whose MBBS is from India. We'll let you know if this changes.</p>
      <button type="button" class="btn btn-dark" style="justify-self:start" onclick="document.getElementById('form-dialog').close()">Back to the page <span class="dot"></span></button>` : `
      <span class="eyebrow">You're in</span>
      <h2 id="form-title">You're registered, ${first}.</h2>
      ${chosen && chosen !== 'Not sure yet'
        ? `<p class="chosen-session">${esc(chosen)}</p><p class="intro">We'll send the joining link to your email and WhatsApp.</p>`
        : `<p class="intro">We'll share the session details and joining link on your email and WhatsApp.</p>`}
      <button type="button" class="btn btn-dark" style="justify-self:start" onclick="document.getElementById('form-dialog').close()">Back to the page <span class="dot"></span></button>`);
  });
  dlg.showModal();
}
document.querySelectorAll('[data-open-form]').forEach(b => b.addEventListener('click', () => openForm(b.dataset.session)));
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

// reveal on scroll
const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } }), {threshold:.12});
document.querySelectorAll('.rv').forEach(el => io.observe(el));

// word-by-word highlight (Bravana "About" effect)
const big = document.getElementById('bigtext');
if (big) {
big.innerHTML = big.textContent.split(' ').map(w => `<span class="w">${w}</span>`).join(' ');
const words = [...big.querySelectorAll('.w')];
function paint(){
  const r = big.getBoundingClientRect(), vh = innerHeight;
  const p = Math.min(1, Math.max(0, (vh*0.85 - r.top) / (r.height + vh*0.35)));
  const n = Math.round(p * words.length);
  words.forEach((w,i) => w.classList.toggle('on', i < n));
}
addEventListener('scroll', paint, {passive:true}); paint();
}

// route progress (programme page) — rounded zigzag
const route = document.getElementById('route');
if (route) {
  const svg = route.querySelector('.route-svg'), bg = svg.querySelector('.route-bg'), fg = svg.querySelector('.route-fg');
  const grad = svg.querySelector('#routeGrad');
  const stops = [...route.querySelectorAll('.stop')];
  const marks = [...route.querySelectorAll('.zone-label, .stop .pin, .flight, .route-end')];
  let total = 0;
  // layout positions relative to the route, ignoring the scroll-reveal slide-in transform
  function box(el){ let x = 0, y = 0, e = el; while (e && e !== route) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return {left:x, top:y, bottom:y + el.offsetHeight, w:el.offsetWidth, h:el.offsetHeight}; }
  function center(el){ const b = box(el); return [b.left + b.w/2, b.top + b.h/2]; }
  function build(){
    const W = route.clientWidth, H = route.scrollHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
    grad.setAttribute('y2', H);
    let p = marks.map(center);
    // phones: one straight line down the pin column
    if (matchMedia('(max-width:820px)').matches) { const lx = center(stops[0].querySelector('.pin'))[0]; p = p.map(([,y]) => [lx, y]); }
    const blocks = marks.map(m => box(m.closest('.stop') || m));
    // orthogonal route: down, across (in the middle of the empty gap between blocks), down
    const pts = [p[0]];
    for (let k = 1; k < p.length; k++) {
      const [x1] = pts[pts.length-1], [x2,y2] = p[k];
      if (Math.abs(x1-x2) > 1) { const my = (blocks[k-1].bottom + blocks[k].top)/2; pts.push([x1,my],[x2,my]); }
      pts.push([x2,y2]);
    }
    const R = Math.min(48, W*0.06);
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let k = 1; k < pts.length-1; k++) {
      const [ax,ay]=pts[k-1],[bx,by]=pts[k],[cx,cy]=pts[k+1];
      const l1 = Math.hypot(bx-ax,by-ay), l2 = Math.hypot(cx-bx,cy-by);
      if (l1 < 1 || l2 < 1) continue;
      const r = Math.min(R, l1/2, l2/2);
      d += ` L${bx-(bx-ax)/l1*r},${by-(by-ay)/l1*r} Q${bx},${by} ${bx+(cx-bx)/l2*r},${by+(cy-by)/l2*r}`;
    }
    const last = pts[pts.length-1]; d += ` L${last[0]},${last[1]}`;
    bg.setAttribute('d', d); fg.setAttribute('d', d);
    total = fg.getTotalLength();
    fg.style.strokeDasharray = total;
    draw();
  }
  function draw(){
    const o = route.getBoundingClientRect(), mid = innerHeight*0.6 - o.top;
    let lo = 0, hi = total;
    if (mid <= 0) hi = 0; else for (let k = 0; k < 22; k++) { const m = (lo+hi)/2; if (fg.getPointAtLength(m).y < mid) lo = m; else hi = m; }
    fg.style.strokeDashoffset = total - hi;
    stops.forEach(s => { const c = s.querySelector('.pin').getBoundingClientRect(); s.classList.toggle('passed', c.top + c.height/2 < innerHeight*0.6); });
  }
  addEventListener('scroll', draw, {passive:true});
  addEventListener('resize', build);
  addEventListener('load', build);
  new ResizeObserver(build).observe(route);
  build();
}
