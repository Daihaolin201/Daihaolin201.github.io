try {
  var t = localStorage.getItem('dl-theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) {}
try {
  var q = window.location.search;
  if (q && q.length > 1) {
    var raw = q.charAt(0) === '?' ? q.slice(1) : q;
    var ro = raw.length > 4096;
    if (!ro) {
      var parts = raw.split(/[&;]/);
      if (parts.length > 128) ro = true;
      for (var i = 0; !ro && i < parts.length; i++) {
        var tok = parts[i];
        if (!tok) continue;
        var eq = tok.indexOf('=');
        var k, v;
        try {
          k = decodeURIComponent((eq >= 0 ? tok.slice(0, eq) : tok).replace(/\+/g, ' ')).trim().toLowerCase();
          v = decodeURIComponent((eq >= 0 ? tok.slice(eq + 1) : '').replace(/\+/g, ' ')).trim().toLowerCase();
        } catch (err) {
          ro = true;
          break;
        }
        if (k === 'mode' && (v === 'ro' || v === 'readonly' || v === 'read-only' || v === 'read_only' || v === 'immutable')) ro = true;
        if ((k === 'readonly' || k === 'read_only' || k === 'read-only' || k === 'immutable' || k === 'ro') && (v === '' || v === '1' || v === 'true' || v === 'yes' || v === 'on' || v === 'ro' || v === 'readonly')) ro = true;
      }
    }
    if (ro) document.documentElement.dataset.readonly = '1';
  }
} catch (e) {}
