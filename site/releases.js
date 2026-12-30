/* Pure rules shared by the pages, the deploy script and the tests: which files a release has and what each one is. */
(function (root) {
  const KINDS = [
    ['win-setup', /^painz-Setup-.+\.exe$/i, 'windows', 'Setup', 'Recommended. Installs for your user, needs no administrator rights and keeps itself up to date.'],
    ['win-zip', /win-x86_64\.zip$/i, 'windows', 'Zip archive', 'For people who want to unpack it themselves. It does not update itself.'],
    ['linux-appimage', /\.AppImage$/, 'linux', 'AppImage', 'Recommended. One file that runs on most distributions and can update itself.'],
    ['linux-tar', /linux-x86_64\.tar\.xz$/, 'linux', 'Archive', 'Unpack it and start the program inside. It does not update itself.'],
  ];
  const order = f => KINDS.findIndex(k => k[0] === f.kind);
  const HEX = /^[0-9a-f]{64}$/;
  /* GitHub's list of releases in, the short public list out. Drafts and files without a checksum never get through. */
  function publicReleases(list) {
    return list.filter(r => r && !r.draft && r.published_at).map(r => ({
      version: String(r.tag_name).replace(/^v/, ''), date: String(r.published_at).slice(0, 10), pre: !!r.prerelease, notes: r.html_url,
      files: (r.assets || []).map(a => {
        const k = KINDS.find(x => x[1].test(a.name)), sha = String(a.digest || '').replace(/^sha256:/, '');
        return k && HEX.test(sha) ? { kind: k[0], os: k[2], name: a.name, size: a.size, sha256: sha, url: a.browser_download_url } : null;
      }).filter(Boolean).sort((a, b) => order(a) - order(b)),
    })).filter(r => r.files.length).sort((a, b) => b.date.localeCompare(a.date) || b.version.localeCompare(a.version, 'en', { numeric: true }));
  }
  /* What a hash is: { ok, release, file } when it belongs to a published file. */
  function findHash(releases, hex) {
    const h = String(hex).trim().toLowerCase();
    for (const release of releases) for (const file of release.files) if (file.sha256 === h) return { ok: true, release, file, latest: release === releases[0] };
    return { ok: false };
  }
  /* A hash out of pasted text: a bare hash, a sha256sum line or PowerShell's output. */
  const readHash = t => (String(t).match(/(?:^|[^0-9a-f])([0-9a-f]{64})(?![0-9a-f])/i) || [])[1]?.toLowerCase() || null;
  const osOf = ua => /Android|iPhone|iPad|Mobile/i.test(ua) ? 'phone' : /Windows/i.test(ua) ? 'windows' : /Mac OS X|Macintosh/i.test(ua) ? 'mac' : /Linux|X11/i.test(ua) ? 'linux' : 'other';
  const mb = n => `${Math.round(n / 1e6)} MB`;
  root.PainzReleases = { KINDS, publicReleases, findHash, readHash, osOf, mb };
})(globalThis);
