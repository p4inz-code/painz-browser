# Sync across devices: plan for 1.2.0

Status: planned for 1.2.0, after 1.0 (decision 59). Nothing here is built. Before any of it is, each section goes through the six planning rounds of rule 26 with the owner, and the verdict is written at the end of this file.

## What it is for

Someone uses Painz on a laptop and a desktop, and wants the same bookmarks, settings and open tabs on both, without giving their browsing to a company.

## The questions each round must answer

### 1. Technical

- Where does the data live? Options to weigh: Mozilla's own sync servers (Painz is Firefox underneath, but using them contacts Mozilla, which Painz otherwise never does), a server the person runs themselves (Firefox's sync server is open source), or no server at all, device to device on the same network.
- Encryption: everything leaves the device encrypted with a key only the person holds. A lost key means lost synced data, and the screen must say so plainly.
- What syncs: bookmarks, Painz settings and themes, workspaces, open tabs, history, passwords. Each is a separate switch, off until chosen.
- What never syncs: anything from a Tor window, Burn history, the protection log.

### 2. Logical

- How two devices are joined (a code shown on one and typed on the other, or a QR code).
- What happens on a conflict, when two devices change the same thing.
- What a new user expects to see, and what happens when a device is lost.

### 3. Design

- The sync page in Settings, the joining screens and the status in the status bar, shown as a prototype first.

### 4. Market

- What people use today (Firefox Sync, Chrome sync, Brave Sync, self-hosted options), what each costs and what people complain about, with sources.

### 5. Features

- What is in 1.2.0, what comes later, and what is left out.

### 6. Audit

- Go, change or drop, with the reason.

## Rules that already apply

- Nothing is sent before the person turns sync on, and the wording names every host it contacts (`design/WORDING.md`).
- No account is required to use Painz without sync.
- No spending (decision 46): a hosted server would cost money, which is one reason a self-run server or device-to-device sync may win.

## Verdict

Not decided yet.
