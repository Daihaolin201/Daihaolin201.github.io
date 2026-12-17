try {
  var t = localStorage.getItem('dl-theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) {}
try {
  var q = window.location.search;
  if (q && q.length > 1) {
    var raw = q.charAt(0) === '?' ? q.slice(1) : q;
    var byteLen = raw.length;
    if (byteLen <= 4096) {
      if (typeof TextEncoder === 'function') {
        byteLen = new TextEncoder().encode(raw).length;
      } else {
        try {
          byteLen = unescape(encodeURIComponent(raw)).length;
        } catch (err) {
          byteLen = 4097;
        }
      }
    }
    var ro = raw.length > 4096 || byteLen > 4096;
    if (!ro) {
      var parts = raw.split(/[&;]/);
      if (parts.length > 128) {
        ro = true;
      } else {
        var seenPolicy = Object.create(null);
        var hppConflict = false;
        for (var i = 0; i < parts.length; i++) {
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
          if (k === 'mode' && (v === 'ro' || v === 'readonly' || v === 'read-only' || v === 'read_only' || v === 'immutable')) {
            ro = true;
            break;
          }
          var isFlagKey = k === 'readonly' || k === 'read_only' || k === 'read-only' || k === 'immutable' || k === 'ro';
          if (
            isFlagKey &&
            (v === '' || v === '1' || v === 'true' || v === 'yes' || v === 'on' || v === 'ro' || v === 'readonly' || v === 'read-only' || v === 'read_only' || v === 'immutable')
          ) {
            ro = true;
            break;
          }
          if (k === 'mode' || isFlagKey) {
            if (k in seenPolicy && seenPolicy[k] !== v) {
              hppConflict = true;
            } else {
              seenPolicy[k] = v;
            }
          }
        }
        if (hppConflict) ro = true;
      }
    }
    if (ro) document.documentElement.dataset.readonly = '1';
  }
} catch (e) {}
