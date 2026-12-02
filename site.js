// Where the visitor came from (ad tags, Facebook click id, referrer). First visit wins for 30 days.
const SRC = (() => {
  const KEY = 'gc_de_src', now = Date.now();
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (saved && now - (saved.t || 0) > 30 * 864e5) saved = null;
  const q = new URLSearchParams(location.search);
  const cur = { utm_source: q.get('utm_source') || '', utm_medium: q.get('utm_medium') || '', utm_campaign: q.get('utm_campaign') || '',
    utm_content: q.get('utm_content') || '', fbclid: q.get('fbclid') || '',
    referrer: document.referrer && document.referrer.indexOf(location.host) < 0 ? document.referrer.slice(0, 200) : '' };
  const hasNew = cur.utm_source || cur.utm_campaign || cur.fbclid;
  if (hasNew || (!saved && cur.referrer)) { saved = Object.assign({ t: now }, cur); try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }
  return saved || cur;
})();
const dlg = document.getElementById('form-dialog');
const box = document.getElementById('form-content');
const closeBtn = '<button type="button" class="close" aria-label="Close registration form" onclick="document.getElementById(\'form-dialog\').close()">×</button>';
const SESSIONS = [
  'A1 German Introductory Class · Friday 27 November · 5:00–5:30 PM IST',
  'Meet Our Experts: Live Q&A · Thursday 3 December 2026',
  'Batch registration · Germany Career Pathway batch · starts 11 December'
];
const isBatch = s => /^Batch (registration|enquiry)/.test(s || '');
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
// Country calling codes: ISO, code, mobile number lengths, example. Source: Google libphonenumber 9.0.20 (245 countries/regions).
// n8n (de-web-otp, de-web-reg) holds the same table and repeats the same check.
const CC_DATA = 'AF,93,9,701234567|AX,358,6.7.8.9.10,412345678|AL,355,9,672123456|DZ,213,9,551234567|AS,1,10,6847331234|AD,376,6.9,312345|AO,244,9,923123456|AI,1,10,2642351234|AG,1,10,2684641234|AR,54,10.11,91123456789|AM,374,8,77123456|AW,297,7,5601234|AC,247,5,40123|AU,61,9,412345678|AT,43,7.8.9.10.11.12.13,664123456|AZ,994,9,401234567|BS,1,10,2423591234|BH,973,8,36001234|BD,880,10,1812345678|BB,1,10,2462501234|BY,375,9,294911911|BE,32,9,470123456|BZ,501,7,6221234|BJ,229,10,195123456|BM,1,10,4413701234|BT,975,8,17123456|BO,591,8,71234567|BA,387,8.9,61123456|BW,267,8,71123456|BR,55,10.11,11961234567|IO,246,7,3801234|VG,1,10,2843001234|BN,673,7,7123456|BG,359,8.9,43012345|BF,226,8,70123456|BI,257,8,79561234|KH,855,8.9,91234567|CM,237,9,671234567|CA,1,10,5062345678|CV,238,7,9911234|BQ,599,7,3181234|KY,1,10,3453231234|CF,236,8,70012345|TD,235,8,63012345|CL,56,9,221234567|CN,86,11,13123456789|CX,61,9,412345678|CC,61,9,412345678|CO,57,10,3211234567|KM,269,7,3212345|CG,242,9,61234567|CD,243,7.9,991234567|CK,682,5,71234|CR,506,8,83123456|CI,225,10,123456789|HR,385,8.9,921234567|CU,53,8,51234567|CW,599,7.8,95181234|CY,357,8,96123456|CZ,420,9,601123456|DK,45,8,34412345|DJ,253,8,77831001|DM,1,10,7672251234|DO,1,10,8092345678|EC,593,9,991234567|EG,20,10,1001234567|SV,503,8,70123456|GQ,240,9,222123456|ER,291,7,7123456|EE,372,7.8,51234567|SZ,268,8,76123456|ET,251,9,911234567|FK,500,5,51234|FO,298,6,211234|FJ,679,7,7012345|FI,358,6.7.8.9.10,412345678|FR,33,9,612345678|GF,594,9,694201234|PF,689,8,87123456|GA,241,7.8,6031234|GM,220,7,3012345|GE,995,9,555123456|DE,49,10.11,15123456789|GH,233,9,231234567|GI,350,8,57123456|GR,30,10,6912345678|GL,299,6,221234|GD,1,10,4734031234|GP,590,9,690001234|GU,1,10,6713001234|GT,502,8,51234567|GG,44,10,7781123456|GN,224,9,601123456|GW,245,9,955012345|GY,592,7,6091234|HT,509,8,34101234|HN,504,8,91234567|HK,852,8,51234567|HU,36,9,201234567|IS,354,7.9,6111234|IN,91,10,8123456789|ID,62,9.10.11.12,812345678|IR,98,10,9123456789|IQ,964,10,7912345678|IE,353,9,850123456|IM,44,10,7924123456|IL,972,9,502345678|IT,39,9.10,3123456789|JM,1,10,8762101234|JP,81,10,9012345678|JE,44,10,7797712345|JO,962,9,790123456|KZ,7,10,7710009998|KE,254,9,712123456|KI,686,8,72001234|XK,383,8,43201234|KW,965,8,50012345|KG,996,9,700123456|LA,856,9.10,2023123456|LV,371,8,21234567|LB,961,7.8,71123456|LS,266,8,50123456|LR,231,7.9,770123456|LY,218,9,912345678|LI,423,7.9,660234567|LT,370,8,61234567|LU,352,9,628123456|MO,853,8,66123456|MG,261,9,321234567|MW,265,9,991234567|MY,60,9.10,123456789|MV,960,7,7712345|ML,223,8,65012345|MT,356,8,96961234|MH,692,7,2351234|MQ,596,9,696201234|MR,222,8,22123456|MU,230,8,52512345|YT,262,9,639012345|MX,52,10,2221234567|FM,691,7,3501234|MD,373,8,62112345|MC,377,8.9,612345678|MN,976,8,88123456|ME,382,8,60123456|MS,1,10,6644923456|MA,212,9,650123456|MZ,258,9,821234567|MM,95,7.8.9.10,92123456|NA,264,9,811234567|NR,674,7,5551234|NP,977,10,9841234567|NL,31,9.11,612345678|NC,687,6,751234|NZ,64,8.9.10,211234567|NI,505,8,81234567|NE,227,8,93123456|NG,234,10,8021234567|NU,683,4.7,8884012|NF,672,6,381234|KP,850,10,1921234567|MK,389,8,72345678|MP,1,10,6702345678|NO,47,8,40612345|OM,968,8,92123456|PK,92,10,3012345678|PW,680,7,6201234|PS,970,9,599123456|PA,507,7.8,61234567|PG,675,8,70123456|PY,595,9,961456789|PE,51,9,912345678|PH,63,10,9051234567|PL,48,9,512345678|PT,351,9,912345678|PR,1,10,7872345678|QA,974,8,33123456|RE,262,9,692123456|RO,40,9,712034567|RU,7,10,9123456789|RW,250,9,720123456|WS,685,7.10,7212345|SM,378,8,66661212|ST,239,7,9812345|SA,966,9,512345678|SN,221,9,701234567|RS,381,8.9.10,601234567|SC,248,7,2510123|SL,232,8,25123456|SG,65,8,81234567|SX,1,10,7215205678|SK,421,9,912123456|SI,386,8,31234567|SB,677,5.7,7421234|SO,252,7.8.9,71123456|ZA,27,5.6.7.8.9,711234567|KR,82,9.10,1020000000|SS,211,9,977123456|ES,34,9,612345678|LK,94,9,712345678|BL,590,9,690001234|SH,290,5,51234|KN,1,10,8697652917|LC,1,10,7582845678|MF,590,9,690001234|PM,508,6.9,551234|VC,1,10,7844301234|SD,249,9,911231234|SR,597,7,7412345|SJ,47,8,41234567|SE,46,9,701234567|CH,41,9,781234567|SY,963,9,944567890|TW,886,9,912345678|TJ,992,9,917123456|TZ,255,9,621234567|TH,66,9,812345678|TL,670,8,77212345|TG,228,8,90112345|TK,690,4.5.6.7,7290|TO,676,7,7715123|TT,1,10,8682911234|TA,290,4,|TN,216,8,20123456|TR,90,10,5012345678|TM,993,8,66123456|TC,1,10,6492311234|TV,688,6.7,901234|VI,1,10,3406421234|UG,256,9,712345678|UA,380,9,501234567|AE,971,9,501234567|GB,44,10,7400123456|US,1,10,2015550123|UY,598,8,94231234|UZ,998,9,912345678|VU,678,7,5912345|VA,39,9.10,3123456789|VE,58,10,4121234567|VN,84,9,912345678|WF,681,6,821234|EH,212,9,650123456|YE,967,9,712345678|ZM,260,9,955123456|ZW,263,9,712345678';
const regionName = (() => { try { const dn = new Intl.DisplayNames(['en'], { type: 'region' }); return iso => dn.of(iso) || iso; } catch (e) { return iso => iso; } })();
const COUNTRIES = CC_DATA.split('|').map(s => { const [iso, cc, len, ex] = s.split(','); return { iso, cc, len: len.split('.').map(Number), ex, name: regionName(iso) }; })
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));
const BY_ISO = Object.fromEntries(COUNTRIES.map(c => [c.iso, c]));
const POPULAR = ['IN', 'AE', 'SA', 'QA', 'OM', 'KW', 'BH', 'GB', 'DE', 'US', 'AU', 'IE', 'NP', 'BD', 'LK'];
// best first guess from the visitor's time zone; India otherwise
const guessIso = () => { try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; return ({ 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Muscat': 'OM', 'Asia/Kuwait': 'KW', 'Asia/Bahrain': 'BH', 'Europe/London': 'GB', 'Europe/Berlin': 'DE', 'Europe/Dublin': 'IE', 'Asia/Kathmandu': 'NP', 'Asia/Dhaka': 'BD', 'Asia/Colombo': 'LK', 'Asia/Singapore': 'SG' })[tz] || 'IN'; } catch (e) { return 'IN'; } };
// national digits for a country, or '' if the length/shape is wrong
function nationalNumber(c, v){
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('00' + c.cc)) d = d.slice(2 + c.cc.length);
  else if (d.startsWith(c.cc) && c.len.includes(d.length - c.cc.length)) d = d.slice(c.cc.length);
  if (d[0] === '0' && c.len.includes(d.length - 1)) d = d.slice(1);
  if (!c.len.includes(d.length)) return '';
  if (c.iso === 'IN' && !/^[6-9]/.test(d)) return '';
  return d;
}
const lenText = c => c.len.length === 1 ? c.len[0] + '-digit' : c.len[0] + ' to ' + c.len[c.len.length - 1] + '-digit';
const spaced = d => d.replace(/(\d{3,5})(?=(\d{3,5})$)/, '$1 ');

function openForm(session){
  box.innerHTML = closeBtn + `
    <span class="eyebrow">Register for a free session</span>
    <h2 id="form-title">Save your seat.</h2>
    ${session
      ? `<p class="chosen-session">${isBatch(session) ? 'Joining the <b>Germany Career Pathway batch · starts 11 December</b>' : 'Registering for <b>' + esc(session) + '</b>'}</p><input type="hidden" name="session" form="reg" value="${esc(session)}">`
      : ''}
    <form id="reg" novalidate>
      ${session ? '' : `
      <fieldset class="field">
        <legend>Which session would you like to join?</legend>
        ${choices('session', [[SESSIONS[1], '<b>Live Q&amp;A</b> with our experts · Thu 3 Dec'], [SESSIONS[2], '<b>Join the batch</b> · starts 11 Dec'], ['Not sure yet', 'Not sure yet']])}
      </fieldset>`}
      <div class="row2">
        <label class="field">First name<input name="first_name" autocomplete="given-name" required></label>
        <label class="field">Last name<input name="last_name" autocomplete="family-name" required></label>
      </div>
      <label class="field">Email<input name="email" type="email" autocomplete="email" required></label>
      <div class="field phone-field">
        <label for="reg-phone">WhatsApp number</label>
        <div class="phone-row">
          <div class="ccp">
            <button type="button" class="cc ccp-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Country code"><span class="ccp-code">+91</span><span class="ccp-caret" aria-hidden="true"></span></button>
            <div class="ccp-pop" hidden>
              <input type="search" class="ccp-search" placeholder="Search country or code" aria-label="Search country or code" autocomplete="off">
              <ul class="ccp-list" role="listbox" aria-label="Country"></ul>
            </div>
          </div>
          <input type="hidden" name="country" value="IN">
          <input id="reg-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="98765 43210" maxlength="18" required>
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

  // --- country code picker ---
  const ccWrap = form.querySelector('.ccp'), ccBtn = ccWrap.querySelector('.ccp-btn'), ccPop = ccWrap.querySelector('.ccp-pop');
  const ccSearch = ccWrap.querySelector('.ccp-search'), ccList = ccWrap.querySelector('.ccp-list'), ccField = form.querySelector('[name="country"]');
  let country = BY_ISO[guessIso()] || BY_ISO.IN, ccActive = 0, ccShown = [];
  const setCountry = c => {
    country = c; ccField.value = c.iso;
    ccBtn.querySelector('.ccp-code').textContent = '+' + c.cc;
    ccBtn.title = c.name + ' (+' + c.cc + ')';
    phone.placeholder = c.iso === 'IN' ? '98765 43210' : spaced(c.ex || '');
  };
  const ccRow = (c, i) => `<li role="option" class="ccp-opt" data-iso="${c.iso}" data-i="${i}" aria-selected="${c.iso === country.iso}"><span>${esc(c.name)}</span><b>+${c.cc}</b></li>`;
  const ccRender = () => {
    const q = ccSearch.value.trim().toLowerCase().replace(/^\+/, '');
    if (!q) {
      const pop = POPULAR.map(i => BY_ISO[i]).filter(Boolean);
      ccShown = pop.concat(COUNTRIES.filter(c => !POPULAR.includes(c.iso)));
      ccList.innerHTML = pop.map(ccRow).join('') + '<li class="ccp-sep" role="presentation">All countries</li>' + ccShown.slice(pop.length).map((c, k) => ccRow(c, k + pop.length)).join('');
    } else {
      ccShown = COUNTRIES.filter(c => c.name.toLowerCase().includes(q) || c.iso.toLowerCase() === q || c.cc.startsWith(q))
        .sort((a, b) => (b.cc === q) - (a.cc === q) || (b.name.toLowerCase().startsWith(q)) - (a.name.toLowerCase().startsWith(q)));
      ccList.innerHTML = ccShown.length ? ccShown.map(ccRow).join('') : '<li class="ccp-empty" role="presentation">No country found</li>';
    }
    ccActive = Math.max(0, ccShown.findIndex(c => c.iso === country.iso)); if (q) ccActive = 0;
    ccPaint(true);
  };
  const ccPaint = scroll => {
    ccList.querySelectorAll('.ccp-opt').forEach(li => li.classList.toggle('is-active', +li.dataset.i === ccActive));
    const a = ccList.querySelector('.ccp-opt.is-active'); if (a && scroll) a.scrollIntoView({ block: 'nearest' });
  };
  const ccOpen = () => { if (phone.readOnly) return; ccPop.hidden = false; ccWrap.classList.add('open'); ccBtn.setAttribute('aria-expanded', 'true'); ccSearch.value = ''; ccRender(); ccSearch.focus(); };
  const ccClose = (focusBtn) => { ccPop.hidden = true; ccWrap.classList.remove('open'); ccBtn.setAttribute('aria-expanded', 'false'); if (focusBtn) ccBtn.focus(); };
  const ccChoose = c => { if (!c) return; const changed = c.iso !== country.iso; setCountry(c); ccClose(false); if (changed && (token.value || !otpRow.hidden)) resetOtp(); phone.focus(); };
  ccBtn.addEventListener('click', () => ccPop.hidden ? ccOpen() : ccClose(true));
  ccSearch.addEventListener('input', ccRender);
  ccList.addEventListener('mousedown', e => e.preventDefault());
  ccList.addEventListener('click', e => { const li = e.target.closest('.ccp-opt'); if (li) ccChoose(BY_ISO[li.dataset.iso]); });
  ccSearch.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); ccActive = Math.min(ccShown.length - 1, ccActive + 1); ccPaint(true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); ccActive = Math.max(0, ccActive - 1); ccPaint(true); }
    else if (e.key === 'Enter') { e.preventDefault(); ccChoose(ccShown[ccActive]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ccClose(true); }
    else if (e.key === 'Tab') ccClose(false);
  });
  document.addEventListener('mousedown', e => { if (!ccPop.hidden && !ccWrap.contains(e.target)) ccClose(false); });
  setCountry(country);
  // pasting a full international number (+971..., 0044...) picks the country by itself
  phone.addEventListener('paste', e => {
    const t = (e.clipboardData || window.clipboardData).getData('text') || '';
    const m = t.trim().replace(/^00/, '+');
    if (m[0] !== '+') return;
    const d = m.replace(/\D/g, '');
    const hit = COUNTRIES.filter(c => d.startsWith(c.cc) && c.len.includes(d.length - c.cc.length)).sort((a, b) => (b.iso === country.iso) - (a.iso === country.iso) || b.cc.length - a.cc.length || (POPULAR.includes(b.iso)) - (POPULAR.includes(a.iso)))[0];
    if (hit) { e.preventDefault(); setCountry(hit); phone.value = d.slice(hit.cc.length); phone.dispatchEvent(new Event('input')); }
  });
  const say = (t, kind) => { msg.textContent = t; msg.className = 'otp-msg' + (kind ? ' is-' + kind : ''); };
  const resetOtp = () => {
    token.value = ''; otpRow.hidden = true; codeIn.value = ''; phone.readOnly = false; ccBtn.disabled = false;
    clearInterval(timer); sendBtn.disabled = false; sendBtn.textContent = 'Send code';
    form.querySelector('.phone-field').classList.remove('verified');
    say("We'll send a 6-digit code to this number on WhatsApp.");
  };
  phone.addEventListener('input', () => { if (token.value || !otpRow.hidden) resetOtp(); });
  sendBtn.addEventListener('click', async () => {
    if (token.value) { resetOtp(); phone.focus(); return; }   // "Change"
    const d = nationalNumber(country, phone.value);
    if (!d) { say(country.iso === 'IN' ? 'Please enter a valid 10-digit Indian mobile number.' : 'Please enter a valid ' + lenText(country) + ' mobile number for ' + country.name + ' (without +' + country.cc + ').', 'err'); phone.focus(); return; }
    sendBtn.disabled = true; sendBtn.textContent = 'Sending…'; say('');
    const res = await post(OTP_URL, { action: 'send', country: country.iso, phone: d });
    if (res.ok) {
      otpRow.hidden = false; codeIn.focus();
      say('Code sent on WhatsApp to +' + country.cc + ' ' + spaced(d) + '. It is valid for 10 minutes.', 'ok');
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
    const res = await post(OTP_URL, { action: 'verify', country: country.iso, phone: nationalNumber(country, phone.value), code });
    verifyBtn.disabled = false; verifyBtn.textContent = 'Verify';
    if (res.ok && res.token) {
      token.value = res.token; otpRow.hidden = true; phone.readOnly = true; ccBtn.disabled = true;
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
      email: fd.get('email').trim(), country: country.iso, phone: nationalNumber(country, fd.get('phone')),
      stage: fd.get('stage') || '', mbbs_from: fd.get('mbbs_from') || '', registration: '',
      query: (fd.get('query') || '').trim(), consent: fd.get('consent') ? 'yes' : '',
      wa_token: token.value, page: location.href.split('?')[0],
      utm_source: SRC.utm_source || '', utm_medium: SRC.utm_medium || '', utm_campaign: SRC.utm_campaign || '',
      utm_content: SRC.utm_content || '', fbclid: SRC.fbclid ? 'yes' : '', referrer: SRC.referrer || ''
    });
    if (!res.ok) {
      submit.disabled = false; update();
      err.textContent = res.error || 'Something went wrong. Please try again.'; err.hidden = false;
      if (/verify/i.test(res.error || '')) resetOtp();
      return;
    }
    if (window.fbq) {
      if (fmg) fbq('trackCustom', 'RegistrationNotEligible', { content_name: chosen || '' });
      else fbq('track', 'Lead', { content_name: chosen || '', content_category: 'Germany pathway' });
    }
    const first = esc(fd.get('first_name').trim());
    box.innerHTML = closeBtn + (fmg ? `
      <span class="eyebrow">Thank you</span>
      <h2 id="form-title">Thank you for your interest, ${first}.</h2>
      <p class="intro">This programme is currently open only to medical students and doctors whose MBBS is from India. We'll let you know if this changes.</p>
      <button type="button" class="btn btn-dark" style="justify-self:start" onclick="document.getElementById('form-dialog').close()">Back to the page <span class="dot"></span></button>` : `
      <span class="eyebrow">You're in</span>
      <h2 id="form-title">You're registered, ${first}.</h2>
      ${isBatch(chosen)
        ? `<p class="chosen-session">Germany Career Pathway batch · starts 11 December</p><p class="intro">You're registered for the batch. Our counsellor will call you shortly to take you through the fees and the next steps to confirm your seat.</p>`
        : chosen && chosen !== 'Not sure yet'
        ? `<p class="chosen-session">${esc(chosen)}</p><p class="intro">We'll send the joining link to your email and WhatsApp.</p>`
        : `<p class="intro">We'll share the session details and joining link on your email and WhatsApp.</p>`}
      <button type="button" class="btn btn-dark" style="justify-self:start" onclick="document.getElementById('form-dialog').close()">Back to the page <span class="dot"></span></button>`);
  });
  dlg.showModal();
}
document.querySelectorAll('[data-open-form]').forEach(b => b.addEventListener('click', () => openForm(b.dataset.session)));
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

// Direct links: germany.goocampusglobal.com/#live-qa opens the form with the Live Q&A already chosen
// Used in WhatsApp / Instagram DM automations. (#a1 removed 27 Nov: the A1 class is over, so that link now just opens the page.)
const DEEP = { 'live-qa': SESSIONS[1] };
function openFromHash(){
  const key = decodeURIComponent(location.hash.slice(1)).toLowerCase();
  if (!(key in DEEP) || dlg.open) return;
  const card = document.getElementById(key);
  if (card) card.scrollIntoView({ block: 'center' });
  openForm(DEEP[key]);
}
addEventListener('hashchange', openFromHash);
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', openFromHash); else openFromHash();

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
