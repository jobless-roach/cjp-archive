// Loaded only by the 404 page. Some link rewriters (Google Alerts share links, chat apps, copied
// text) glue query junk or punctuation onto a real address, e.g. /chapter/public-loot/&ct=ga&cd=...
// Cut that off and try the clean address once.
(function () {
  var p = location.pathname;
  var clean = p.replace(/(&|%26).*$/, '').replace(/[)\].,;:'"!]+$/, '');
  if (clean && clean.charAt(clean.length - 1) !== '/' && !/\.[a-z0-9]+$/i.test(clean)) clean += '/';
  if (clean && clean !== p) location.replace(clean + location.hash);
})();
