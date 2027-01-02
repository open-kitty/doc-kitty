// Optional progressive enhancement: announce new messages in the open topic.
// The page works without it (reload to see new messages).
(function () {
  var el = document.getElementById('poll');
  if (!el) return;
  var topic = el.dataset.topic, after = el.dataset.after;
  function tick() {
    fetch('/t/' + topic + '/poll?after=' + encodeURIComponent(after), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.new) return;
        el.textContent = '';
        var a = document.createElement('a');
        a.href = '/t/' + topic;
        a.textContent = d.new + ' new message(s) — reload';
        el.appendChild(a);
      })
      .catch(function () {});
  }
  setInterval(tick, 10000);
})();
