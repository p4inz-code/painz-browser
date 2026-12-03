# Security

## Reporting a vulnerability
Please report security problems **privately** through GitHub: **Security → Report a vulnerability** on <https://github.com/p4inz-code/painz-browser/security/advisories/new>.
Don't open a public issue for something that could be exploited. You'll get an answer as soon as I can; this is a solo project.

If the problem is in Firefox itself and not in anything Painz added, please also report it to Mozilla at <https://www.mozilla.org/security/bug-bounty/>, because the fix has to come from them.

## What is protected, and what isn't yet
Painz Browser is at milestone M0 (build pipeline). There is no release yet, so nothing below is shipping. This is the intended design:

- **Patched engine.** Painz follows Firefox ESR and rebases on every point release, so Mozilla's security fixes reach users. If a Painz release is more than one ESR point release behind, treat it as out of date.
- **Verified sources.** The build downloads the Firefox source for the version pinned in `upstream/VERSION` and refuses to continue if its SHA-256 does not match `upstream/SHA256`.
- **Verified updates.** Each release lists a SHA-256 for every file. The updater will install a download only if it matches.
- **Known gap:** the checksum is published in the same place as the file. It protects against a corrupted download, not against a compromised release. Signature checking with an offline key is planned (see open item O2 in [PLAN.md](PLAN.md)).
- **Sandbox.** Firefox's content sandbox and site isolation (Fission) stay on.

## Supported versions
Only the latest release and the latest ESR line it is built on.

## Verify a download yourself
Every release lists the SHA-256 of each file. On Windows:
```
certutil -hashfile painz-browser-<version>-setup.exe SHA256
```
