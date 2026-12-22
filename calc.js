// Residential quote calculator. Prices must match the price list on residential.html.
(function () {
  var root = document.querySelector('[data-calc]');
  if (!root) return;
  var PRODUCTS = 20, CARPET = 150, CARPET_MIN = 1, JOB_MIN = 150;
  var EOL_BASE = 250, EOL_BED = 100, EOL_BATH = 80;
  var mode = 'hourly';
  var lines = root.querySelector('.calc-lines');
  var totalEl = root.querySelector('[data-total]');
  var noteEl = root.querySelector('[data-note]');
  var bookBtn = root.querySelector('[data-calc-book]');
  var rows = [].slice.call(root.querySelectorAll('.calc-row'));
  var carpetBox = root.querySelector('[data-carpet]');
  var carpetOut = root.querySelector('.calc-carpet output');
  var summary = '';

  function money(n) { return '$' + n.toLocaleString('en-AU', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }
  function hrs(n) { return n + (n === 1 ? ' hr' : ' hrs'); }
  function selected() { return rows.filter(function (r) { return r.querySelector('input').checked; }); }
  function hoursOf(r) { return parseFloat(r.querySelector('output').textContent); }
  // One service: its own minimum applies. Several in one visit: the visit minimum is the largest
  // of their minimums, and each service can be as short as 1 hour.
  function floorOf(r) { return selected().length > 1 ? 1 : +r.dataset.min; }
  function visitMin() { return Math.max.apply(null, selected().map(function (r) { return +r.dataset.min; }).concat(0)); }
  function totalHours() { return selected().reduce(function (s, r) { return s + hoursOf(r); }, 0); }

  function render() {
    var items = [], quoteOnly = '', total = 0;
    if (mode === 'hourly') {
      var sel = selected();
      if (sel.length > 1 && totalHours() < visitMin()) { // keep the visit at its minimum
        var r0 = sel[0]; r0.querySelector('output').textContent = hoursOf(r0) + (visitMin() - totalHours());
      }
      sel.forEach(function (r) {
        var h = hoursOf(r), rate = +r.dataset.rate;
        items.push([r.dataset.name, hrs(h) + ' × ' + money(rate), h * rate]);
      });
      if (sel.length && root.querySelector('[data-products]').checked) items.push(['Cleaning products supplied', '1 visit', PRODUCTS]);
      if (!sel.length) quoteOnly = 'Choose at least one service.';
    } else {
      var beds = +root.querySelector('[data-beds]').value, baths = +root.querySelector('[data-baths]').value;
      var maxBaths = beds === 0 ? 1 : beds <= 2 ? 2 : 3;
      if (beds >= 5 || baths >= 4 || root.querySelector('[data-storey]').checked) quoteOnly = 'Homes with 5+ bedrooms, 4+ bathrooms or two storeys get a custom quote. Send us the details below.';
      else if (baths > maxBaths) quoteOnly = 'That layout is unusual for our fixed prices, so we\'ll quote it. Send us the details below.';
      else items.push(['End of lease: ' + (beds ? beds + ' bed' : 'studio') + ', ' + baths + ' bath', 'fixed price, products included', EOL_BASE + beds * EOL_BED + baths * EOL_BATH]);
    }
    if (carpetBox.checked && !quoteOnly) {
      var rooms = +carpetOut.textContent;
      items.push(['Carpet steam cleaning', rooms + (rooms === 1 ? ' room' : ' rooms') + ' × ' + money(CARPET) + ', subject to inspection', rooms * CARPET]);
    }
    var sub = items.reduce(function (s, it) { return s + it[2]; }, 0);
    if (!quoteOnly && items.length && sub < JOB_MIN) items.push(['Minimum charge', 'jobs start at ' + money(JOB_MIN), JOB_MIN - sub]);
    lines.innerHTML = '';
    items.forEach(function (it) {
      total += it[2];
      var tr = document.createElement('tr');
      tr.innerHTML = '<th></th><td></td>';
      tr.firstChild.innerHTML = '';
      tr.firstChild.appendChild(document.createTextNode(it[0]));
      var sm = document.createElement('small'); sm.textContent = it[1]; tr.firstChild.appendChild(sm);
      tr.lastChild.textContent = money(it[2]);
      lines.appendChild(tr);
    });
    totalEl.textContent = quoteOnly ? 'Quote' : money(total);
    var visitHrs = mode === 'hourly' ? totalHours() : 0;
    noteEl.textContent = quoteOnly || (mode === 'hourly' && selected().length > 1 ? 'One visit of ' + hrs(visitHrs) + ' (minimum ' + hrs(visitMin()) + ').' : '');
    summary = quoteOnly ? '' : items.map(function (it) { return it[0] + ' (' + it[1] + ') ' + money(it[2]); }).join('; ') + ' = ' + money(total);
    // update stepper limits
    rows.forEach(function (r) {
      var on = r.querySelector('input').checked;
      r.classList.toggle('off', !on);
      var minus = r.querySelector('[data-step^="-"]');
      var others = totalHours() - (on ? hoursOf(r) : 0);
      minus.disabled = !on || hoursOf(r) - 0.5 < floorOf(r) || (selected().length > 1 && others + hoursOf(r) - 0.5 < visitMin());
      r.querySelector('[data-step="0.5"]').disabled = !on || hoursOf(r) >= 12;
    });
    root.querySelector('.calc-carpet').classList.toggle('off', !carpetBox.checked);
    root.querySelector('.calc-carpet [data-step="-1"]').disabled = !carpetBox.checked || +carpetOut.textContent <= CARPET_MIN;
    root.querySelector('.calc-carpet [data-step="1"]').disabled = !carpetBox.checked || +carpetOut.textContent >= 15;
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step]');
    if (b) {
      var out = b.parentNode.querySelector('output');
      out.textContent = +out.textContent + parseFloat(b.dataset.step);
      render();
    }
    var tab = e.target.closest('[data-mode]');
    if (tab) {
      mode = tab.dataset.mode;
      root.querySelectorAll('[data-mode]').forEach(function (t) { t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
      root.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p.dataset.panel !== mode; });
      render();
    }
  });
  root.addEventListener('change', function (e) {
    var row = e.target.closest('.calc-row');
    if (row && e.target.checked) { // reset a newly ticked service to its own minimum
      row.querySelector('output').textContent = selected().length > 1 ? Math.min(+row.dataset.min, 2) : row.dataset.min;
    }
    if (row && !e.target.checked && selected().length === 1) { // back to one service: its minimum applies again
      var r = selected()[0];
      if (hoursOf(r) < +r.dataset.min) r.querySelector('output').textContent = r.dataset.min;
    }
    render();
  });

  // "Request this booking" opens the booking dialog with the estimate attached
  bookBtn.addEventListener('click', function () {
    var dlg = document.getElementById('res-quote');
    if (!dlg || !dlg.showModal) { location.hash = 'quote'; return; }
    var sel = dlg.querySelector('select[name="sector"]');
    var want = 'Residential: A combination of these';
    if (mode === 'eol') want = 'Residential: End of lease';
    else if (selected().length === 1 && !carpetBox.checked) want = 'Residential: ' + selected()[0].dataset.name.replace('&amp;', '&');
    [].forEach.call(sel.options, function (o) { if (o.textContent === want) sel.value = o.value || o.textContent; });
    if (mode === 'eol') {
      var bd = dlg.querySelector('[data-extra="Bedrooms"]'), bt = dlg.querySelector('[data-extra="Bathrooms"]');
      var b = +root.querySelector('[data-beds]').value, t = +root.querySelector('[data-baths]').value;
      bd.value = b === 0 ? '0 / studio' : b >= 5 ? '5+' : String(b);
      bt.value = t >= 4 ? '4+' : String(t);
    }
    var msg = dlg.querySelector('textarea[name="message"]');
    if (msg && (!msg.value || /^Estimate from the calculator/.test(msg.value))) msg.value = summary ? 'Estimate from the calculator: ' + summary + '\n' : '';
    dlg.showModal();
    dlg.querySelector('input[name="suburb"]').focus();
  });
  render();
})();
