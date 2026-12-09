// Mobile menu
(function () {
  var nav = document.querySelector('nav');
  var btn = document.querySelector('.nav-toggle');
  if (!nav || !btn) return;
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.querySelectorAll('ul a').forEach(function (a) {
    a.addEventListener('click', function () {
      nav.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    });
  });
})();

// Enquiry (quote request) form → F10 Google Sheet "Enquiries" tab + email to F10.
// If the sheet can't be reached, the visitor is offered a text message or call instead,
// so no enquiry is silently lost.
var F10_SHEET_URL = 'https://script.google.com/macros/s/AKfycbyFNFaX3HNSzGg85JoDpeDRt2FhvnH2rbML6lvaH9bH5azkO9U9K7HlxIU_AWiS6bs8/exec';
var F10_MOBILE = '+61420264998';

document.querySelectorAll('form[data-enquiry]').forEach(function (form) {
  var status = form.querySelector('.form-status');
  var button = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (form.querySelector('.hp input').value) return; // bot
    if (!form.reportValidity()) return;

    var data = new FormData(form);
    var payload = { type: 'enquiry', page: location.pathname };
    ['business', 'name', 'phone', 'email', 'sector', 'suburb', 'message'].forEach(function (k) { payload[k] = data.get(k) || ''; });
    if (!payload.business.trim()) payload.business = 'Household: ' + payload.name; // sheet needs a business column value
    var extras = [].map.call(form.querySelectorAll('[data-extra]'), function (el) {
      return el.value ? el.dataset.extra + ': ' + el.value : '';
    }).filter(Boolean);
    if (extras.length) payload.message = extras.join(' · ') + '\n' + payload.message;

    button.disabled = true;
    button.textContent = 'Sending…';
    status.textContent = '';
    fetch(F10_SHEET_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || res.error || !res.id) throw new Error((res && res.error) || 'failed');
        // Count the lead in Google Ads and GA4 only once the sheet has saved it. No personal data is sent.
        if (typeof gtag === 'function') {
          try {
            gtag('event', 'conversion', { send_to: 'AW-18624009887/Nr-cCM7zrMgdEJ-tz7BF', transaction_id: String(res.id) });
            gtag('event', 'generate_lead', { form_page: payload.page, service: payload.sector });
          } catch (err) {}
        }
        form.reset();
        button.textContent = 'Request received ✓';
        status.textContent = "Thanks, we've got it. We'll call you back shortly.";
      })
      .catch(function () {
        var text = 'F10 enquiry\nBusiness: ' + payload.business + '\nContact: ' + payload.name + '\nPhone: ' + payload.phone +
          '\nEmail: ' + payload.email + '\nType: ' + payload.sector + '\nSuburb: ' + payload.suburb + '\nNotes: ' + payload.message;
        button.disabled = false;
        button.textContent = 'Send enquiry';
        status.innerHTML = 'Sorry, that didn’t go through. Please <a href="sms:' + F10_MOBILE + '?&body=' + encodeURIComponent(text) +
          '">text it to us</a> or call <a href="tel:' + F10_MOBILE + '">0420 264 998</a>.';
      });
  });
});

// Preselect the service in the form: contact.html?service=appliance, or links with data-pick="appliance"
(function () {
  function pick(key) {
    document.querySelectorAll('form[data-enquiry] select[name="sector"] option').forEach(function (o) {
      if (o.dataset.key === key) o.selected = true;
    });
  }
  var q = new URLSearchParams(location.search).get('service');
  if (q) pick(q);
  document.querySelectorAll('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function () { pick(a.dataset.pick); });
  });
})();

// Free-quote dialog (residential): buttons with data-service open it with the service preselected
(function () {
  var dlg = document.getElementById('res-quote');
  if (!dlg || !dlg.showModal) return;
  var sel = dlg.querySelector('select[name="sector"]');
  document.querySelectorAll('.quote-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var want = b.dataset.service ? 'Residential: ' + b.dataset.service : '';
      sel.value = '';
      [].forEach.call(sel.options, function (o) { if (want && o.textContent === want) sel.value = o.value || o.textContent; });
      dlg.showModal();
      (want ? dlg.querySelector('input[name="suburb"]') : sel).focus();
    });
  });
  dlg.querySelector('[data-close]').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
})();
