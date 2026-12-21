/* ICAM Courses Australia copy of the SkillReady booking script. data-nobooks hides the WA Act book set.
   Course booking: dates and seats from SkillReady Live; payment by PayPal (made and taken on Live's server) or, for companies, by invoice.
   0.9.59: book for yourself, for someone else, or for a group; pay now or (when switched on in Live) invoice the company.
   0.9.60: "Bought together": the book set (collect or post) and, with the 1-Day, Exam Prep. A page with
   <body data-shop="books"> sells the book set on its own (no date step). */
(function () {
  var API = 'https://live.skillready.com.au/api/public';
  var $ = function (id) { return document.getElementById(id); };
  var TZ = 'Australia/Perth';
  var fmt = function (d, o) { return new Intl.DateTimeFormat('en-AU', Object.assign({ timeZone: TZ }, o)).format(new Date(d)); };
  var ymd = function (d) { return fmt(d, { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-'); };
  var aud = function (c) { return 'A$' + (c / 100).toLocaleString('en-AU', { minimumFractionDigits: 2 }); };
  var COURSE = document.body.getAttribute('data-course') || 'tectra_s26', ENQ = document.body.getAttribute('data-enquire') || './schedule-26-statutory-supervisor.html#enquire';
  var NOBOOKS = document.body.hasAttribute('data-nobooks');
  var SHOP = document.body.getAttribute('data-shop') || '', allCourses = [], booksTouched = false;
  var courses = [], byDay = {}, month = null, pick = null, details = null, paypalLoaded = null, cfg = null, who = 'me', pay = 'paypal';
  var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };

  // Two-day courses (ICAM): "Thursday 7 and Friday 8 January 2027".
  function twoDay(c) { return c.endsAt && ymd(c.startsAt) !== ymd(c.endsAt); }
  function when(c, w) {
    var o = { weekday: w, day: 'numeric', month: w, year: 'numeric' };
    if (!twoDay(c)) return fmt(c.startsAt, o);
    return fmt(c.startsAt, { weekday: w }) + ' ' + fmt(c.startsAt, { day: 'numeric' }) + ' and ' + fmt(c.endsAt, { weekday: w }) + ' ' + fmt(c.endsAt, { day: 'numeric', month: w, year: 'numeric' });
  }
  // ---- extra form parts, added here so every booking page gets them ----
  var form = $('bkForm');
  var css = document.createElement('style');
  css.textContent = '.bk__who{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px;border:0;padding:0;min-width:0}.bk__who legend{font-weight:700;margin-bottom:8px;width:100%;padding:0}#bkForm .bk__who label,#bkForm label.bk__chk{display:flex;flex-direction:row;align-items:center;gap:8px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:600;color:inherit;margin:0}#bkForm .bk__who label{border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:10px 14px;cursor:pointer;flex:0 1 auto}#bkForm .bk__who label:has(input:checked){border-color:#F2BA2F;background:rgba(242,186,47,.12)}#bkForm .bk__who input,#bkForm label.bk__chk input{width:18px;height:18px;margin:0;accent-color:#F2BA2F;flex:none}#bkForm label.bk__chk{margin:4px 0 10px;cursor:pointer}.bk__h{font-weight:700;margin:16px 0 8px}.bk__ppl{display:grid;gap:10px}.bk__p{border:1px solid rgba(255,255,255,.16);border-radius:10px;padding:10px 12px;display:grid;gap:8px}.bk__p .row{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bk__p b{font-size:14px;color:#F2BA2F}.bk__p .bk__x{justify-self:end;background:none;border:0;text-decoration:underline;cursor:pointer;color:inherit;opacity:.7;font-size:13px}.bk__add{background:none;color:inherit;border:1px dashed rgba(255,255,255,.35);border-radius:10px;padding:9px 12px;cursor:pointer;font-weight:600;width:100%;margin-top:10px}.bk__add:hover{border-color:#F2BA2F;color:#F2BA2F}.bk__note{font-size:13px;opacity:.7;margin:6px 0 0}.bk__inv{display:grid;gap:8px;margin-top:4px}.bk__inv .row{display:grid;grid-template-columns:1fr 1fr;gap:8px}#bkAddr{display:grid;gap:8px}#bkAddr[hidden]{display:none}.bk__xt{border:1px solid rgba(242,186,47,.45);border-radius:12px;padding:12px 14px;margin-top:16px;display:grid;gap:10px}.bk__xt>p.bk__h{margin:0;color:#F2BA2F}.bk__opt{display:grid;gap:8px;border-top:1px solid rgba(255,255,255,.12);padding-top:10px}.bk__opt:first-of-type{border-top:0;padding-top:0}.bk__opt .bk__sub{display:grid;gap:8px;padding-left:26px}.bk__opt .bk__sub .row{display:grid;grid-template-columns:1fr 1fr;gap:8px}#bkForm .bk__qty{display:flex;flex-direction:row;align-items:center;gap:8px;text-transform:none;letter-spacing:0;font-size:14px}#bkForm .bk__qty input{width:80px}@media(max-width:560px){.bk__opt .bk__sub .row{grid-template-columns:1fr}.bk__opt .bk__sub{padding-left:0}}@media(max-width:560px){.bk__p .row,.bk__inv .row{grid-template-columns:1fr}}';
  document.head.appendChild(css);
  var whoBox = document.createElement('fieldset');
  whoBox.className = 'bk__who';
  whoBox.innerHTML = '<legend>Who is this booking for?</legend><label><input type="radio" name="who" value="me" checked> Just me</label><label><input type="radio" name="who" value="others"> Someone else or a group</label>';
  form.insertBefore(whoBox, form.firstChild);
  var youHead = document.createElement('p'); youHead.className = 'bk__h'; youHead.textContent = 'Your details'; youHead.hidden = true;
  form.insertBefore(youHead, whoBox.nextSibling);
  var empLabel = form.employer.closest('label');
  var people = document.createElement('div');
  people.hidden = true;
  people.innerHTML = '<p class="bk__h">Who is coming</p><label class="bk__chk"><input type="checkbox" id="meToo"> I am coming too</label><div class="bk__ppl" id="ppl"></div><button type="button" class="bk__add" id="addP">+ Add a person</button><p class="bk__note">Each person needs their own email. Their joining details go there.</p>';
  var modes = $('modes');
  form.insertBefore(people, modes);
  var payBox = document.createElement('div');
  payBox.hidden = true;
  payBox.innerHTML = '<fieldset class="bk__who" style="margin-top:14px"><legend>How would you like to pay?</legend><label><input type="radio" name="pay" value="paypal" checked> Pay now by card or PayPal</label><label><input type="radio" name="pay" value="invoice"> Invoice my company</label></fieldset>' +
    '<div class="bk__inv" id="invBox" hidden><label>Company name<input name="invCompany" maxlength="160" autocomplete="organization"></label><div class="row"><label>Company ABN (optional)<input name="invAbn" maxlength="20"></label><label>Purchase order (optional)<input name="invPo" maxlength="60"></label></div><label>Accounts email for the invoice (optional)<input name="invEmail" type="email" maxlength="200"></label><p class="bk__note">Places are confirmed straight away and the invoice is emailed to you (and accounts).</p></div>';
  form.insertBefore(payBox, $('bkErr'));
  // ---- bought together: book set and Exam Prep ----
  var xt = document.createElement('div');
  xt.className = 'bk__xt'; xt.hidden = true;
  xt.innerHTML = '<p class="bk__h">' + (SHOP === 'books' ? 'The book set' : 'Bought together') + '</p>' +
    '<div class="bk__opt" id="optEp" hidden><label class="bk__chk"><input type="checkbox" id="epOn"> <span>Add <b>Exam Prep</b> to get ready for the statutory supervisor exam <span id="epFrom"></span></span></label>' +
      '<div class="bk__sub" id="epBox" hidden><label>Exam Prep date<select id="epDate"></select></label><p class="bk__note" id="epNote"></p></div></div>' +
    '<div class="bk__opt" id="optBk" hidden><label class="bk__chk"' + (SHOP === 'books' ? ' hidden' : '') + '><input type="checkbox" id="bkOn"' + (SHOP === 'books' ? ' checked' : '') + '> <span>Add the <b id="bkName"></b>, <span id="bkPrice"></span> each incl. GST</span></label>' +
      '<div class="bk__sub" id="bkBox"' + (SHOP === 'books' ? '' : ' hidden') + '>' + (SHOP === 'books' ? '<p style="margin:0"><b id="bkName2"></b>, <span id="bkPrice2"></span> each incl. GST</p>' : '') +
      '<label class="bk__qty">How many sets <input type="number" id="bkQty" min="1" max="50" value="1"></label>' +
      '<fieldset class="bk__who" style="margin:0"><legend>How would you like to get them?</legend><label><input type="radio" name="bkDel" value="collect" checked> Collect</label><label id="bkPostL"><input type="radio" name="bkDel" value="post"> <span>Post to me (<span id="bkPost"></span>)</span></label></fieldset>' +
      '<p class="bk__note" id="bkCollect"></p>' +
      '<div id="bkAddr" hidden><label>Post to (name)<input name="shName" maxlength="120" autocomplete="name"></label><label>Street address<input name="shLine1" maxlength="160" autocomplete="address-line1"></label><label>Address line 2 (optional)<input name="shLine2" maxlength="160" autocomplete="address-line2"></label><div class="row"><label>Suburb or town<input name="shSuburb" maxlength="80" autocomplete="address-level2"></label><label>State<select name="shState"><option value="WA">WA</option><option>NSW</option><option>VIC</option><option>QLD</option><option>SA</option><option>TAS</option><option>ACT</option><option>NT</option></select></label></div><div class="row"><label>Postcode<input name="shPost" maxlength="4" inputmode="numeric" autocomplete="postal-code"></label><span></span></div></div>' +
      '</div></div>';
  form.insertBefore(xt, payBox);
  var epName = function (c) { return c.courseType === 'exam_online' ? 'Online Exam Prep' : 'Exam Prep in the room'; };
  function epDates() {
    if (!pick || COURSE !== 'tectra_s26') return [];
    var after = +new Date(pick.endsAt || pick.startsAt);
    return allCourses.filter(function (c) { return (c.courseType === 'exam_prep' || c.courseType === 'exam_online') && +new Date(c.startsAt) >= after && c.seatsLeft > 0; }).slice(0, 30);
  }
  function headCount() { return who === 'me' ? 1 : $('ppl').children.length + ($('meToo').checked ? 1 : 0); }
  function drawExtras() {
    var b = !NOBOOKS && cfg && cfg.books, eps = epDates();
    $('optEp').hidden = !eps.length;
    if (eps.length) {
      var keep = $('epDate').value;
      $('epDate').innerHTML = eps.map(function (c) { return '<option value="' + c.id + '">' + epName(c) + ', ' + fmt(c.startsAt, { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + fmt(c.startsAt, { hour: 'numeric', minute: '2-digit' }).toLowerCase() + '</option>'; }).join('');
      if (keep && eps.some(function (c) { return c.id === keep; })) $('epDate').value = keep;
      var lo = Math.min.apply(null, eps.map(function (c) { return c.totalCents; }));
      $('epFrom').textContent = '(from ' + aud(lo) + ' per person incl. GST)';
      drawEpNote();
    } else $('epOn').checked = false;
    $('optBk').hidden = !b;
    if (b) {
      ['bkName', 'bkName2'].forEach(function (id) { if ($(id)) $(id).textContent = b.name; });
      ['bkPrice', 'bkPrice2'].forEach(function (id) { if ($(id)) $(id).textContent = aud(b.totalCents); });
      $('bkPostL').hidden = b.postTotalCents == null;
      $('bkPost').textContent = b.postTotalCents ? '+' + aud(b.postTotalCents) + ' postage' : 'free postage';
      $('bkCollect').textContent = b.collectNote || '';
      if (!booksTouched && SHOP !== 'books') $('bkQty').value = Math.max(1, headCount());
    }
    xt.hidden = $('optEp').hidden && $('optBk').hidden;
  }
  function drawEpNote() {
    var c = allCourses.filter(function (x) { return x.id === $('epDate').value; })[0];
    $('epNote').textContent = c ? (c.courseType === 'exam_online' ? 'Online by video. ' : 'In the room' + (c.venue ? ' at ' + c.venue : '') + '. ') + 'Everyone on this booking is added. ' + aud(c.totalCents) + ' per person incl. GST.' : '';
  }
  function drawDel() { var post = (form.querySelector('input[name="bkDel"]:checked') || {}).value === 'post'; $('bkAddr').hidden = !post; $('bkCollect').hidden = post; if (post && !form.shName.value) form.shName.value = form.name.value; }
  $('epOn').addEventListener('change', function () { $('epBox').hidden = !$('epOn').checked; });
  $('epDate').addEventListener('change', drawEpNote);
  $('bkOn').addEventListener('change', function () { $('bkBox').hidden = !$('bkOn').checked; });
  $('bkQty').addEventListener('input', function () { booksTouched = true; });
  xt.addEventListener('change', function (e) { if (e.target.name === 'bkDel') drawDel(); });
  $('addP').addEventListener('click', function () { drawExtras(); });
  $('ppl').addEventListener('click', function (e) { if (e.target.classList.contains('bk__x')) drawExtras(); });
  function modeSel(i) {
    if (!pick || pick.modes.length < 2) return '';
    return '<label>Attending<select data-k="mode"><option value="room">In the room</option><option value="online">Online</option></select></label>';
  }
  function addPerson() {
    var n = $('ppl').children.length + 1, d = document.createElement('div');
    d.className = 'bk__p';
    d.innerHTML = '<b>Person ' + n + '</b><div class="row"><label>Full name<input data-k="name" maxlength="120"></label><label>Email<input data-k="email" type="email" maxlength="200"></label></div><div class="row"><label>Mobile<input data-k="phone" type="tel" maxlength="40"></label>' + modeSel(n) + '</div>' + (n > 1 ? '<button type="button" class="bk__x">Remove</button>' : '');
    $('ppl').appendChild(d);
  }
  $('addP').addEventListener('click', function () { if ($('ppl').children.length < 20) addPerson(); });
  $('ppl').addEventListener('click', function (e) { if (e.target.classList.contains('bk__x')) { e.target.closest('.bk__p').remove(); [].forEach.call($('ppl').children, function (p, i) { p.querySelector('b').textContent = 'Person ' + (i + 1); }); } });
  function setWho(v) {
    who = v;
    var others = v === 'others';
    youHead.hidden = !others; people.hidden = !others;
    empLabel.firstChild.textContent = others ? 'Company (optional)' : 'Employer (optional)';
    modes.hidden = others ? !$('meToo').checked || (pick && pick.modes.length < 2) : false;
    var lg = modes.querySelector('legend');
    if (lg) { if (!lg.getAttribute('data-me')) lg.setAttribute('data-me', lg.textContent); lg.textContent = others ? 'How will you attend? (you)' : lg.getAttribute('data-me'); }
    if (others && !$('ppl').children.length) addPerson();
    $('toPay').textContent = pay === 'invoice' ? 'Continue' : 'Continue to payment';
  }
  whoBox.addEventListener('change', function (e) { if (e.target.name === 'who') { setWho(e.target.value); drawExtras(); } });
  $('meToo').addEventListener('change', function () { setWho(who); drawExtras(); });
  payBox.addEventListener('change', function (e) { if (e.target.name === 'pay') { pay = e.target.value; $('invBox').hidden = pay !== 'invoice'; if (pay === 'invoice' && !form.invCompany.value) form.invCompany.value = form.employer.value; setWho(who); } });
  function resetPeople() { $('ppl').innerHTML = ''; if (who === 'others') addPerson(); }

  function err(id, msg) { var e = $(id); e.textContent = msg || ''; e.hidden = !msg; }
  function show(step) { ['stepDate', 'stepDetails', 'stepPay', 'stepDone'].forEach(function (s) { $(s).hidden = s !== step && !(s === 'stepDate' && step !== 'stepDone' && SHOP !== 'books'); }); }

  function call(method, path, body) {
    return fetch(API + path, { method: method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.message || 'Something went wrong. Please try again.'); return j; }); });
  }

  function drawCal() {
    var cal = $('cal');
    if (!courses.length) { cal.innerHTML = '<p class="bk__muted">No dates are open for online booking right now. Please <a href="' + ENQ + '">send us an enquiry</a>.</p>'; return; }
    var first = new Date(month + '-01T00:00:00Z'), y = first.getUTCFullYear(), m = first.getUTCMonth();
    var days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), lead = (first.getUTCDay() + 6) % 7; // weeks start Monday
    var months = Object.keys(byDay).map(function (k) { return k.slice(0, 7); }).sort();
    var h = '<div class="cal__head"><button type="button" class="cal__nav" data-go="-1" aria-label="Previous month"' + (month <= months[0] ? ' disabled' : '') + '>&#8249;</button><b>' + new Intl.DateTimeFormat('en-AU', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first) + '</b><button type="button" class="cal__nav" data-go="1" aria-label="Next month"' + (month >= months[months.length - 1] ? ' disabled' : '') + '>&#8250;</button></div>';
    h += '<div class="cal__grid" role="grid">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return '<span class="cal__dow">' + d + '</span>'; }).join('');
    for (var i = 0; i < lead; i++) h += '<span></span>';
    for (var d = 1; d <= days; d++) {
      var key = month + '-' + String(d).padStart(2, '0'), c = byDay[key];
      if (!c) { h += '<span class="cal__day cal__day--off">' + d + '</span>'; continue; }
      var full = c.seatsLeft <= 0, sel = pick && pick.id === c.id;
      h += '<button type="button" class="cal__day cal__day--open' + (full ? ' cal__day--full' : '') + (sel ? ' is-sel' : '') + '" data-id="' + c.id + '"' + (full ? ' disabled' : '') + ' aria-label="' + fmt(c.startsAt, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + (full ? 'full' : 'available') + '"><b>' + d + '</b>' + (full ? '<small>Full</small>' : '') + '</button>';
    }
    cal.innerHTML = h + '</div>';
  }

  $('cal').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.go) { var t = new Date(month + '-01T00:00:00Z'); t.setUTCMonth(t.getUTCMonth() + Number(b.dataset.go)); month = t.toISOString().slice(0, 7); drawCal(); return; }
    pick = courses.filter(function (c) { return c.id === b.dataset.id; })[0];
    drawCal();
    var hm = { hour: 'numeric', minute: '2-digit' };
    // Two-day courses with different finish times (ICAM): "Day 1 8:30 am to 5:00 pm, Day 2 8:30 am to 4:30 pm".
    var times = pick.dayTimes && pick.dayTimes.length > 1
      ? pick.dayTimes.map(function (d, i) { return 'Day ' + (i + 1) + ' ' + fmt(d.startsAt, hm) + ' to ' + fmt(d.endsAt, hm); }).join(', ')
      : fmt(pick.startsAt, hm) + (pick.endsAt ? ' to ' + fmt(pick.endsAt, hm) : '') + (twoDay(pick) ? ' each day' : '');
    $('picked').innerHTML = '<b>' + when(pick, 'long') + '</b>, ' + times;
    document.querySelectorAll('#modes input').forEach(function (r) { var ok = pick.modes.indexOf(r.value) >= 0; r.disabled = !ok; r.closest('label').hidden = !ok; if (!ok) r.checked = false; });
    if (pick.modes.length === 1) document.querySelector('#modes input[value="' + pick.modes[0] + '"]').checked = true;
    if (pick.venue) $('venueText').textContent = pick.venue;
    resetPeople(); setWho(who); drawExtras();
    err('bkErr'); show('stepDetails');
    $('stepDetails').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('bkForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, mode = f.querySelector('input[name="mode"]:checked');
    var okEmail = function (x) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x); };
    var me = { name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), employer: f.employer.value.trim() };
    if (me.name.length < 2) return err('bkErr', 'Please add your full name.');
    if (!okEmail(me.email)) return err('bkErr', SHOP === 'books' ? 'Please add a valid email. Your receipt goes here.' : who === 'me' ? 'Please add a valid email. Your joining details go here.' : 'Please add a valid email for you. Your confirmation goes here.');
    var list = [];
    if (SHOP !== 'books' && (who === 'me' || $('meToo').checked)) {
      var myMode = pick.modes.length === 1 ? pick.modes[0] : (mode ? mode.value : '');
      if (!myMode) return err('bkErr', 'Please choose in the room or online.');
      list.push({ name: me.name, email: me.email, phone: me.phone, employer: me.employer, mode: myMode });
    }
    if (SHOP !== 'books' && who === 'others') {
      var rows = [].slice.call($('ppl').children);
      for (var i = 0; i < rows.length; i++) {
        var g = function (k) { var el = rows[i].querySelector('[data-k="' + k + '"]'); return el ? el.value.trim() : ''; };
        var p = { name: g('name'), email: g('email'), phone: g('phone'), employer: me.employer, mode: g('mode') || pick.modes[0] };
        if (!p.name && !p.email && rows.length > 1) continue;
        if (p.name.length < 2) return err('bkErr', 'Please add the full name for person ' + (i + 1) + '.');
        if (!okEmail(p.email)) return err('bkErr', 'Please add a valid email for ' + p.name + '. Their joining details go there.');
        list.push(p);
      }
      if (!list.length) return err('bkErr', 'Please add the person you are booking for.');
    }
    var seen = {};
    for (var j = 0; j < list.length; j++) { var k = list[j].email.toLowerCase(); if (seen[k]) return err('bkErr', list[j].email + ' is in the list twice. Each person needs their own email.'); seen[k] = 1; }
    if (pick && list.length > pick.seatsLeft) return err('bkErr', 'Only ' + pick.seatsLeft + ' places are left on this date.');
    // Bought together
    var ep = null, books = null, B = !NOBOOKS && cfg && cfg.books;
    if (!$('optEp').hidden && $('epOn').checked) {
      ep = allCourses.filter(function (c) { return c.id === $('epDate').value; })[0];
      if (!ep) return err('bkErr', 'Please choose the Exam Prep date.');
      if (list.length > ep.seatsLeft) return err('bkErr', 'Only ' + ep.seatsLeft + ' Exam Prep places are left on that date.');
    }
    if (B && !$('optBk').hidden && $('bkOn').checked) {
      var q = parseInt($('bkQty').value, 10);
      if (!(q >= 1 && q <= 50)) return err('bkErr', 'Please check how many book sets (1 to 50).');
      var del = (f.querySelector('input[name="bkDel"]:checked') || {}).value || 'collect';
      books = { qty: q, delivery: del };
      if (del === 'post') {
        var sh = { name: f.shName.value.trim(), line1: f.shLine1.value.trim(), line2: f.shLine2.value.trim(), suburb: f.shSuburb.value.trim(), state: f.shState.value, postcode: f.shPost.value.trim(), phone: me.phone };
        if (sh.name.length < 2) return err('bkErr', 'Please add who the books are posted to.');
        if (sh.line1.length < 3) return err('bkErr', 'Please add the street address for posting.');
        if (sh.suburb.length < 2) return err('bkErr', 'Please add the suburb or town.');
        if (!/^\d{4}$/.test(sh.postcode)) return err('bkErr', 'Please check the postcode.');
        books.shipTo = sh;
      }
    }
    if (SHOP === 'books' && !books) return err('bkErr', 'The book set is not available online right now. Please email us.');
    var inv = null;
    if (pay === 'invoice') {
      inv = { company: f.invCompany.value.trim(), abn: f.invAbn.value.trim(), po: f.invPo.value.trim(), billingEmail: f.invEmail.value.trim() };
      if (inv.company.length < 2) return err('bkErr', 'Please add the company name for the invoice.');
      if (inv.billingEmail && !okEmail(inv.billingEmail)) return err('bkErr', 'Please check the accounts email.');
    }
    err('bkErr');
    details = { booker: { name: me.name, email: me.email, phone: me.phone, company: (inv && inv.company) || me.employer }, attendees: list, pay: pay };
    if (pick) details.classId = pick.id;
    if (ep) details.addOn = { classId: ep.id };
    if (books) details.books = books;
    if (inv) details.invoice = inv;
    var n = list.length, both = pick && pick.modes.length > 1, row = function (k, v, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
    var price = 0, gst = 0, h = '';
    if (pick) {
      h += row('Course', pick.course + (pick.units && pick.course.indexOf(pick.units) < 0 ? ' (' + pick.units.replace(/ · /g, ', ') + ')' : ''));
      h += row('Date', when(pick, 'short') + (n === 1 && both ? ', ' + (list[0].mode === 'room' ? 'in the room' : 'online') : ''));
      h += row(n === 1 ? 'Name' : 'People', list.map(function (p) { return esc(p.name) + (n > 1 && both ? ' (' + (p.mode === 'room' ? 'room' : 'online') + ')' : ''); }).join(', '));
      if (who === 'others') h += row('Booked by', esc(me.name));
      h += row('Course fee', (n > 1 ? n + ' × ' + aud(pick.priceCents) + ' = ' : '') + aud(pick.priceCents * n) + ' + GST');
      price += pick.priceCents * n; gst += pick.gstCents * n;
    }
    if (ep) {
      h += row(epName(ep), fmt(ep.startsAt, { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + (n > 1 ? n + ' × ' + aud(ep.priceCents) + ' = ' : '') + aud(ep.priceCents * n) + ' + GST');
      price += ep.priceCents * n; gst += ep.gstCents * n;
    }
    if (books) {
      var ex = Math.round(B.totalCents / 1.1), pex = B.postTotalCents ? Math.round(B.postTotalCents / 1.1) : 0;
      h += row('Book set', esc(B.name) + ', ' + (books.qty > 1 ? books.qty + ' × ' + aud(ex) + ' = ' : '') + aud(ex * books.qty) + ' + GST');
      price += ex * books.qty; gst += (B.totalCents - ex) * books.qty;
      if (books.delivery === 'post') { h += row('Postage', aud(pex) + ' + GST to ' + esc(books.shipTo.suburb + ' ' + books.shipTo.state)); price += pex; gst += (B.postTotalCents || 0) - pex; }
      else h += row('Books', 'Collect');
    }
    h += row('GST', aud(gst)) + row('Total', aud(price + gst), 'bk__total');
    if (inv) h += row('Invoice to', esc(inv.company) + (inv.po ? ', PO ' + esc(inv.po) : ''));
    $('sum').innerHTML = h;
    show('stepPay'); err('payErr');
    $('stepPay').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (pay === 'invoice') return showInvoiceButton();
    $('ppBox').hidden = false; var ib = $('invGo'); if (ib) ib.hidden = true;
    loadPayPal().then(renderButtons).catch(function (x) { err('payErr', x.message); });
  });
  /** The thank-you message after paying or confirming an invoice. */
  function doneMsg(r, invoice) {
    var n = details.attendees.length, self = n === 1 && details.attendees[0].email.toLowerCase() === details.booker.email.toLowerCase();
    var t = 'Thanks ' + esc(details.booker.name.split(' ')[0]) + '. ';
    if (pick) t += (self ? 'You are' : n === 1 ? esc(details.attendees[0].name) + ' is' : (n === 2 ? 'Both people are' : 'All ' + n + ' people are')) + ' booked on the ' + esc(pick.course) + ' on <b>' + when(pick, 'long') + '</b>' + (invoice ? '' : ' at ' + fmt(pick.startsAt, { hour: 'numeric', minute: '2-digit' })) + '.';
    if (details.addOn) { var ep = allCourses.filter(function (c) { return c.id === details.addOn.classId; })[0]; if (ep) t += ' ' + epName(ep) + ' is booked for <b>' + fmt(ep.startsAt, { weekday: 'long', day: 'numeric', month: 'long' }) + '</b>.'; }
    if (details.books) t += ' Your ' + (details.books.qty === 1 ? 'book set' : details.books.qty + ' book sets') + (details.books.delivery === 'post' ? ' will be posted to ' + esc(details.books.shipTo.suburb) + '.' : ' will be ready to collect.') + (pick || invoice ? '' : ' Order ' + esc(r.number) + '.');
    t += invoice ? ' Invoice ' + esc(r.number) + ' for ' + aud(r.totalCents) + ' incl. GST is on its way to ' + esc(r.email) + '.' : ' Paid ' + aud(r.totalCents) + ' incl. GST.';
    if (pick && !self) t += (invoice ? '' : ' Your receipt is on its way to ' + esc(details.booker.email) + '.') + ' Each person gets their own joining email.';
    if (!pick && !invoice) t += ' Your receipt is on its way to ' + esc(details.booker.email) + '.';
    $('doneText').innerHTML = t;
    var dh = $('stepDone').querySelector('h2'); if (dh && !pick) dh.textContent = 'Order confirmed';
    doneNote(pick ? self : null);
    show('stepDone'); $('stepDone').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function doneNote(self) {
    var p = $('doneText').nextElementSibling;
    if (!p || p.id) return;
    if (!p.getAttribute('data-me')) p.setAttribute('data-me', p.textContent);
    p.hidden = self === null;
    p.textContent = self ? p.getAttribute('data-me') : 'Each person gets an email with a link to create their account in SkillReady Live and fill in their enrolment form before the day. Ask them to check their junk folder if it has not arrived within a few minutes.';
  }
  function showInvoiceButton() {
    $('ppBox').hidden = true;
    var b = $('invGo');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = 'invGo'; b.textContent = 'Confirm booking and send the invoice';
      $('ppBox').parentNode.insertBefore(b, $('ppBox'));
      b.addEventListener('click', function () {
        b.disabled = true; err('payErr');
        call('POST', '/bookings', details).then(function (r) {
          doneMsg(r, true);
        }).catch(function (x) { err('payErr', x.message); }).then(function () { b.disabled = false; });
      });
    }
    b.hidden = false;
  }
  $('back').addEventListener('click', function () { show('stepDetails'); });

  function loadPayPal() {
    if (paypalLoaded) return paypalLoaded;
    paypalLoaded = call('GET', '/paypal').then(function (cfg) {
      if (!cfg.ready) throw new Error('Online payment is not switched on yet. Please send us an enquiry to book.');
      return new Promise(function (ok, bad) {
        var s = document.createElement('script');
        s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(cfg.clientId) + '&currency=AUD&intent=capture&components=buttons&locale=en_AU';
        s.onload = ok; s.onerror = function () { paypalLoaded = null; bad(new Error('PayPal did not load. Please refresh the page and try again.')); };
        document.head.appendChild(s);
      });
    });
    return paypalLoaded;
  }

  var buttons = null;
  function renderButtons() {
    if (buttons) return;
    buttons = window.paypal.Buttons({
      style: { layout: 'vertical', color: 'gold', shape: 'pill', label: 'pay' },
      createOrder: function () { err('payErr'); return call('POST', '/bookings', details).then(function (r) { return r.orderId; }).catch(function (x) { err('payErr', x.message); throw x; }); },
      onApprove: function (data) {
        return call('POST', '/bookings/' + encodeURIComponent(data.orderID) + '/capture').then(function (r) {
          doneMsg(r, false);
        }).catch(function (x) { err('payErr', x.message); });
      },
      onCancel: function () { err('payErr', 'Payment cancelled. Nothing was charged. You can try again.'); },
      onError: function () { err('payErr', 'PayPal had a problem. Nothing was charged. Please try again.'); },
    });
    buttons.render('#ppBox');
  }

  call('GET', '/paypal').then(function (c) { cfg = c; if (c.invoice) payBox.hidden = false; drawExtras(); if (SHOP === 'books') startBooks(); }).catch(function () {});
  /** Books-only page: no date step, no people, just the buyer, the books and how to get them. */
  function startBooks() {
    whoBox.hidden = true; youHead.hidden = false; people.hidden = true; modes.hidden = true; modes.style.display = 'none';
    modes.querySelectorAll('input').forEach(function (r) { r.required = false; });
    $('toPay').textContent = 'Continue to payment';
    var h2 = $('stepDetails').querySelector('h2'); if (h2) { h2.lastChild.textContent = ' Your order'; if (h2.firstElementChild) h2.firstElementChild.textContent = '1'; }
    var h3 = $('stepPay').querySelector('h2 span'); if (h3) h3.textContent = '2';
    var sel = $('pickedDate') || $('stepDetails').querySelector('.bk__picked'); if (sel) sel.hidden = true;
    if (!(cfg && cfg.books)) { $('stepDetails').innerHTML = '<p class="bk__muted">The book set is not available to order online right now. Please email info@skillready.com.au.</p>'; }
    $('stepDate').hidden = true; $('stepDetails').hidden = false;
  }
  if (SHOP === 'books') { $('back').textContent = 'Change my details'; }
  if (SHOP !== 'books') call('GET', '/courses').then(function (r) {
    allCourses = r.courses || [];
    courses = allCourses.filter(function (c) { return c.courseType === COURSE; });
    courses.forEach(function (c) { byDay[ymd(c.startsAt)] = c; });
    var open = courses.filter(function (c) { return c.seatsLeft > 0; })[0] || courses[0];
    month = open ? ymd(open.startsAt).slice(0, 7) : null;
    drawCal();
  }).catch(function () { $('cal').innerHTML = '<p class="bk__muted">Dates could not be loaded. Please refresh, or <a href="' + ENQ + '">send us an enquiry</a>.</p>'; });
})();
