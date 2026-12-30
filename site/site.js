/* The website's behaviour: menu, light and dark, the download centre and the hash checker. The list of releases is a file
   on this same site (data/releases.json), written when a release is published, so a visit asks no other company anything. */
const R = PainzReleases, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const GH = 'https://github.com/p4inz-code/painz-browser';
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k !== null)); return n; };

$('.navb').addEventListener('click', e => { const open = $('header nav').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', open); });
$('.theme').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = t; document.documentElement.removeAttribute('style'); try { localStorage.setItem('painz-site-theme', t); } catch (e) {} });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]'); if (!b) return; const was = b.dataset.label || (b.dataset.label = b.textContent);
  try { await navigator.clipboard.writeText(b.dataset.copy || $(b.dataset.from).textContent); b.textContent = 'Copied'; } catch (x) { b.textContent = 'Could not copy'; }
  setTimeout(() => { b.textContent = was; }, 1600);
});
const releases = fetch('data/releases.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => d.releases);
releases.catch(() => {});
const os = R.osOf(navigator.userAgent), mainFile = (rel, o) => rel.files.find(f => f.kind === (o === 'linux' ? 'linux-appimage' : 'win-setup'));
const osName = { windows: 'Windows', linux: 'Linux' };

/* every main download button: the right file for this system, or an honest word when there is none */
(async () => {
  const spots = $$('[data-get]'); if (!spots.length) return;
  let list; try { list = await releases; } catch (e) { list = null; }
  for (const s of spots) {
    const note = s.parentNode.parentNode.querySelector('[data-getnote]'), rel = list && list[0], f = rel && osName[os] && mainFile(rel, os);
    if (f) { s.href = 'download.html?get=' + f.kind; s.textContent = `Download for ${osName[os]}`; if (note) note.textContent = `Version ${rel.version}, ${R.mb(f.size)}. Free.${rel.pre ? ' This is a beta.' : ''}`; }
    else if (rel) { s.textContent = 'See all downloads'; if (note) note.textContent = os === 'phone' ? 'Painz is for computers. There is no phone version.' : os === 'mac' ? 'There is no macOS version yet. Windows and Linux are ready.' : `Version ${rel.version}.`; }
    else if (note) note.textContent = 'The public beta is still being tested. The download appears here when it is published.';
  }
})();

/* ---------- download centre ---------- */
const fileRow = (f, primary) => {
  const k = R.KINDS.find(x => x[0] === f.kind);
  return el('div', { className: 'file' }, el('div', {}, el('h3', { textContent: `${k[3]}, ${R.mb(f.size)}` }), el('p', { textContent: k[4] })),
    el('a', { className: 'btn' + (primary ? ' primary' : ''), href: f.url, textContent: 'Download', ariaLabel: `Download ${f.name}`, onclick: () => started(f) }),
    el('div', { className: 'sha' }, el('code', { textContent: f.sha256 }), copyBtn(f.sha256, 'Copy SHA-256')));
};
const copyBtn = (text, label) => { const b = el('button', { type: 'button', className: 'copy', textContent: label }); b.dataset.copy = text; return b; };
function started(f) {
  const win = f.os === 'windows', box = $('#next');
  const steps = win ? ['Check the file with the hash checker, so you know it is the one we published.', 'Open it. Windows says the publisher is unknown, because Painz is not code signed. Choose More info, then Run anyway.', 'Setup installs Painz for your user and asks what to add. Nothing else is installed.']
    : ['Check the file with the hash checker, so you know it is the one we published.', f.kind === 'linux-appimage' ? `Make it runnable: chmod +x ${f.name}` : `Unpack it: tar xf ${f.name}`, 'Start it. Painz opens its first-run page.'];
  box.replaceChildren(el('h2', { textContent: 'Your download should be starting', style: 'font-size:26px' }), el('p', { className: 'dim' }, `${f.name}. If nothing happens, `, el('a', { href: f.url, textContent: 'use this direct link' }), '.'),
    el('ol', {}, ...steps.map(s => el('li', { textContent: s }))), el('p', { style: 'margin-top:18px' }, el('a', { className: 'btn', href: 'verify.html', textContent: 'Open the hash checker' })));
  box.hidden = false; box.scrollIntoView({ block: 'center' }); box.focus({ preventScroll: true });
}
if ($('#centre')) (async () => {
  const c = $('#centre'), pick = $('#pick');
  let list; try { list = await releases; } catch (e) { list = null; }
  if (!list || !list.length) {
    pick.replaceChildren(el('h2', { textContent: list ? 'The public beta is not out yet' : 'The list of downloads did not load' }),
      el('p', { className: 'dim', textContent: list ? 'It is being tested on Windows and Linux. The files appear on this page when the release is published. Until then, a file that calls itself Painz did not come from us.' : 'Reload the page, or open the releases on GitHub, where the same files are.' }),
      el('div', { className: 'acts' }, el('a', { className: 'btn primary', href: list ? GH : GH + '/releases', textContent: list ? 'Follow on GitHub' : 'Open the releases' }), el('a', { className: 'btn', href: 'app.html', textContent: 'Try the design in your browser' })));
    c.hidden = true; return;
  }
  const rel = list[0], f = osName[os] && mainFile(rel, os);
  if (f) {
    pick.replaceChildren(el('h2', { textContent: `Painz ${rel.version} for ${osName[os]}` }), el('p', { className: 'dim', textContent: `${R.mb(f.size)}, 64-bit, published ${rel.date}.${rel.pre ? ' A beta, for people who can report problems.' : ''}` }),
      el('a', { className: 'btn primary', href: f.url, textContent: `Download for ${osName[os]}`, onclick: () => started(f) }), el('p', { className: 'small' }, 'SHA-256 ', el('code', { textContent: f.sha256 })));
  } else pick.replaceChildren(el('h2', { textContent: os === 'mac' ? 'No macOS version yet' : 'Painz is for computers' }), el('p', { className: 'dim', textContent: 'The files for Windows and Linux are below.' }));
  for (const o of ['windows', 'linux']) {
    const files = rel.files.filter(x => x.os === o);
    $(`#f-${o}`).replaceChildren(...(files.length ? files.map((x, i) => fileRow(x, i === 0)) : [el('p', { className: 'dim', textContent: 'This release has no file for this system.' })]));
  }
  $('#ver').textContent = `Version ${rel.version}, published ${rel.date}.`; $('#notes').href = rel.notes;
  // a button on another page asked for one file: start it once, from the visitor's own click there
  const want = new URLSearchParams(location.search).get('get'), wf = want && rel.files.find(x => x.kind === want);
  if (wf) { history.replaceState(null, '', location.pathname); location.assign(wf.url); started(wf); }
})();

/* ---------- release history ---------- */
if ($('#history')) (async () => {
  let list; try { list = await releases; } catch (e) { $('#history').replaceChildren(el('li', {}, el('b', { textContent: 'The list did not load' }), el('a', { href: GH + '/releases', textContent: 'Open the releases on GitHub' }))); return; }
  $('#history').replaceChildren(...(list.length ? list.map(r => el('li', {}, el('b', { textContent: `${r.version}${r.pre ? ' (beta)' : ''}, ${r.date}` }), el('a', { href: r.notes, textContent: 'Notes and files' }))) : [el('li', {}, el('b', { textContent: 'No public release yet' }), 'The first beta is being tested. Its notes will be listed here.')]));
})();

/* ---------- hash checker ---------- */
if ($('#drop')) {
  const drop = $('#drop'), input = $('#file'), bar = $('#bar'), say = $('#res'); let hash = null, worker = null;
  const show = (cls, head, ...rest) => { say.className = 'res ' + cls; say.replaceChildren(el('h2', { textContent: head }), ...rest); say.hidden = false; };
  const p = t => el('p', { className: 'dim', textContent: t });
  async function judge(name) {
    const shown = el('p', {}, el('code', { textContent: hash }), ' ', copyBtn(hash, 'Copy'));
    let list = null; try { list = await releases; } catch (e) {}
    const pasted = $('#paste').value.trim(), given = R.readHash(pasted), hit = list ? R.findHash(list, hash) : { ok: false };
    if (hit.ok) return show('good', 'This is a genuine Painz file', p(`It is ${hit.file.name} from Painz ${hit.release.version}, published ${hit.release.date}.${hit.latest ? '' : ' A newer version is out, so download that one instead.'}`), shown);
    if (given) return given === hash ? show('good', 'The file matches the SHA-256 you pasted', p('That is only worth something if you copied the SHA-256 from the Painz download page or from the release on GitHub.'), shown)
      : show('bad', 'The file does not match', p('It is not the file that SHA-256 belongs to. Do not run it. Delete it and download it again.'), shown);
    if (!list) return show('', 'The list of published files did not load', p('This is the SHA-256 of your file. Compare it with the one on the release page yourself.'), shown);
    if (!list.length) return show('', 'Nothing to compare it with yet', p(`No Painz release is public yet, so ${name} can not be one of ours. This is its SHA-256.`), shown);
    show('bad', 'This is not a file we published', p('It may be damaged, half downloaded, changed by someone, or simply another program. Do not run it as Painz. Download it again from this site.'), shown);
  }
  function check(file) {
    if (!file) return; if (worker) worker.terminate();
    hash = null; say.hidden = true; $('#what').textContent = `Reading ${file.name}`; bar.hidden = false; bar.firstElementChild.style.width = '0';
    worker = new Worker('sha256.js');
    const fail = m => { bar.hidden = true; $('#what').textContent = 'Drop a file here'; show('bad', 'The file could not be read', p(m)); };
    worker.onerror = () => fail('Your browser stopped the checker. Use the commands below instead.');
    worker.onmessage = e => {
      const d = e.data; if (d.error) return fail(d.error);
      if (d.hex) { hash = d.hex; bar.hidden = true; $('#what').textContent = `Checked ${file.name}`; worker.terminate(); judge(file.name); return; }
      const pct = Math.round(d.done / d.of * 100); bar.firstElementChild.style.width = pct + '%'; bar.setAttribute('aria-valuenow', pct);
    };
    worker.postMessage(file);
  }
  $('#choose').addEventListener('click', () => input.click());
  input.addEventListener('change', () => { check(input.files[0]); input.value = ''; });
  for (const t of ['dragenter', 'dragover']) addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); });
  addEventListener('dragleave', e => { if (!e.relatedTarget) drop.classList.remove('over'); });
  addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); check(e.dataTransfer.files[0]); });
  $('#cmp').addEventListener('submit', async e => {
    e.preventDefault(); const h = R.readHash($('#paste').value);
    if (hash) return judge('the file');
    if (!h) return show('', 'That is not a SHA-256', p('A SHA-256 is 64 letters and digits, from 0 to 9 and a to f.'));
    let list = []; try { list = await releases; } catch (x) {} const hit = R.findHash(list, h);
    hit.ok ? show('good', 'That SHA-256 belongs to a Painz file', p(`${hit.file.name}, version ${hit.release.version}. Now check your own copy above.`)) : show(list.length ? 'bad' : '', list.length ? 'We never published a file with that SHA-256' : 'No Painz release is public yet', p('Choose your file above to see its own SHA-256.'));
  });
}

/* ---------- the live prototype on the home page ---------- */
if ($('#frame')) {
  const fr = $('#frame'), pr = $('iframe', fr), fit = () => { const s = fr.clientWidth / 1280; pr.style.transform = `scale(${s})`; fr.style.height = 800 * s + 'px'; };
  new ResizeObserver(fit).observe(fr); fit();
  $('#pals').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pr.contentWindow.postMessage({ painz: 'preset', id: b.dataset.id }, location.origin); $$('button', $('#pals')).forEach(x => x.setAttribute('aria-pressed', x === b)); picked = true; });
  let picked = false;
  addEventListener('message', e => { if (!picked || e.origin !== location.origin || !e.data || e.data.painz !== 'vars') return; const r = document.documentElement; for (const [k, v] of Object.entries(e.data.vars)) r.style.setProperty(k, v); r.dataset.theme = e.data.scheme; });
}
