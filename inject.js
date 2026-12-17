(function() {
    'use strict';

    // Script ini dijalankan di MAIN world (dunia halaman Shopee) oleh manifest.
    // Tugasnya: menangkap isi CSV hasil "Buat Link Massal" lalu mengirimnya ke
    // content script (isolated world) via window.postMessage.

    var armed = false;
    var sent = false;

    function looksLikeCSV(t) {
        if (!t || typeof t !== 'string') return false;
        var trimmed = t.trim();
        if (!trimmed) return false;

        // JSON payloads containing affiliate links (some regions return JSON).
        if (armed && (trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[')) {
            var ljson = trimmed.toLowerCase();
            var hasLink = ljson.indexOf('affiliate_link') !== -1 || ljson.indexOf('affiliatelink') !== -1 ||
                ljson.indexOf('link_komisi') !== -1 || ljson.indexOf('commission_link') !== -1;
            var hasId = ljson.indexOf('item_id') !== -1 || ljson.indexOf('product_id') !== -1 || ljson.indexOf('itemid') !== -1;
            if (hasLink && hasId) return true;
        }

        var firstLine = t.split(/\r?\n/, 1)[0] || '';
        if (firstLine.length > 4000) return false;
        var lower = firstLine.toLowerCase();
        var hasDelim = firstLine.indexOf('\t') !== -1 ||
            firstLine.indexOf(',') !== -1 ||
            firstLine.indexOf(';') !== -1;
        if (!hasDelim) return false;

        var hasKnownHeader = lower.indexOf('id produk') !== -1 ||
            lower.indexOf('product id') !== -1 ||
            lower.indexOf('item id') !== -1 ||
            lower.indexOf('link komisi') !== -1 ||
            lower.indexOf('affiliate link') !== -1 ||
            lower.indexOf('product link') !== -1 ||
            lower.indexOf('item link') !== -1 ||
            (lower.indexOf('commission') !== -1 &&
                (lower.indexOf('product') !== -1 || lower.indexOf('item') !== -1 || lower.indexOf('link') !== -1)) ||
            (lower.indexOf('komisi') !== -1 && lower.indexOf('produk') !== -1);
        if (hasKnownHeader) return true;

        // When armed (user explicitly triggered mass-link export), accept any
        // plausible delimited table that looks like it contains product/link data.
        if (!armed) return false;
        var lines = t.split(/\r?\n/).filter(function(l) { return l.trim().length > 0; });
        if (lines.length < 2) return false;
        var looksLikeTable = lower.indexOf('link') !== -1 ||
            lower.indexOf('product') !== -1 ||
            lower.indexOf('item') !== -1 ||
            lower.indexOf('commission') !== -1 ||
            lower.indexOf('komisi') !== -1 ||
            lower.indexOf('nama') !== -1 ||
            lower.indexOf('name') !== -1 ||
            lower.indexOf('harga') !== -1 ||
            lower.indexOf('price') !== -1;
        return looksLikeTable;
    }

    function send(text, source) {
        if (!armed || sent || !looksLikeCSV(text)) return;
        sent = true;
        try {
            window.postMessage({ __shopeeExtractorCSV: true, text: text, source: source || '' }, '*');
        } catch (e) {}
    }

    window.addEventListener('message', function(e) {
        if (e.source !== window) return;
        var d = e.data;
        if (!d || typeof d !== 'object') return;
        if (d.__shopeeExtractorArm) { armed = true; sent = false; }
        if (d.__shopeeExtractorDisarm) { armed = false; }
    });

    // --- fetch ---
    var origFetch = window.fetch;
    if (typeof origFetch === 'function') {
        window.fetch = function() {
            var args = arguments;
            var reqUrl = '';
            try {
                reqUrl = (args[0] && args[0].url) ? args[0].url : String(args[0] || '');
            } catch (e) {}
            var p = origFetch.apply(this, args);
            if (armed && !sent) {
                try {
                    p.then(function(resp) {
                        if (resp && typeof resp.clone === 'function') {
                            var ct = '';
                            try { ct = (resp.headers && resp.headers.get('content-type')) || ''; } catch (e2) {}
                            resp.clone().text().then(function(t) {
                                send(t, 'fetch:' + ct + ' ' + reqUrl.slice(0, 180));
                            }).catch(function() {});
                        }
                    }).catch(function() {});
                } catch (e) {}
            }
            return p;
        };
    }

    // --- XMLHttpRequest ---
    var origOpen = XMLHttpRequest.prototype.open;
    var origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function() {
        try { this.__seUrl = arguments[1]; } catch (e) {}
        return origOpen.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function() {
        var xhr = this;
        if (armed && !sent) {
            try {
                xhr.addEventListener('load', function() {
                    try { send(xhr.responseText, 'xhr:' + String(xhr.__seUrl || '').slice(0, 180)); } catch (e) {}
                });
            } catch (e) {}
        }
        return origSend.apply(this, arguments);
    };

    // --- Blob URL (paling umum untuk download CSV) ---
    var origCreateObjectURL = URL.createObjectURL;
    if (typeof origCreateObjectURL === 'function') {
        URL.createObjectURL = function(blob) {
            if (armed && !sent && blob && typeof blob.text === 'function') {
                var blobType = '';
                try { blobType = blob.type || ''; } catch (e) {}
                blob.text().then(function(t) { send(t, 'blob:' + blobType); }).catch(function() {});
            }
            return origCreateObjectURL.apply(URL, arguments);
        };
    }

    // --- Anchor download (href langsung ke server) ---
    var origAnchorClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function() {
        try {
            if (armed && !sent) {
                var href = this.href || '';
                var isDownload = this.hasAttribute('download') ||
                    href.indexOf('csv') !== -1 || href.indexOf('export') !== -1 ||
                    href.indexOf('link') !== -1;
                if (isDownload && href && href.indexOf('blob:') !== 0 && href.indexOf('javascript:') !== 0) {
                    origFetch.call(window, href, { credentials: 'include' })
                        .then(function(r) { return r.text(); })
                        .then(function(t) { send(t, 'anchor:' + href.slice(0, 180)); })
                        .catch(function() {});
                }
            }
        } catch (e) {}
        return origAnchorClick.apply(this, arguments);
    };

    // --- window.open ---
    var origWindowOpen = window.open;
    if (typeof origWindowOpen === 'function') {
        window.open = function(url) {
            try {
                if (armed && !sent && url && typeof url === 'string' &&
                    url.indexOf('blob:') !== 0 && url.indexOf('javascript:') !== 0) {
                    origFetch.call(window, url, { credentials: 'include' })
                        .then(function(r) { return r.text(); })
                        .then(function(t) { send(t, 'window.open:' + String(url).slice(0, 180)); })
                        .catch(function() {});
                }
            } catch (e) {}
            return origWindowOpen.apply(window, arguments);
        };
    }
})();
