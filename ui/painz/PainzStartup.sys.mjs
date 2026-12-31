/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Makes the new tab page Painz's own local page (milestone 1.7). It runs once the profile is ready.
// The page ships inside the browser, so opening a tab makes no network request.

const START_URL = "chrome://browser/content/painz/start.html";

// A short note at the bottom of the window, drawn by Painz. It leaves on its own after a moment, or stays until the next
// note when ms is 0.
export function showNote(win, text, ms = 2200) {
  const doc = win.document;
  let box = doc.getElementById("painz-note");
  if (!box) {
    box = doc.createElementNS("http://www.w3.org/1999/xhtml", "div");
    box.id = "painz-note";
    box.setAttribute("role", "status");
    box.setAttribute("aria-live", "polite");
    (doc.getElementById("painz-statusbar") || doc.getElementById("browser")).before(box);
  }
  box.textContent = text;
  box.hidden = false;
  win.clearTimeout(box.timer);
  if (ms) {
    box.timer = win.setTimeout(() => { box.hidden = true; }, ms);
  }
}

// Gives a panel the height its page needs, up to what the window has room for, so nothing is cut off half way.
// The frame's load event does not reach this window, so the page is looked at until it has drawn something.
function fitPanel(frame, tries = 20) {
  const win = frame.documentGlobal;
  win.setTimeout(() => {
    const height = frame.contentDocument?.body?.firstElementChild?.getBoundingClientRect().height;
    if (height) {
      frame.style.height = `${Math.min(Math.ceil(height) + 2, Math.max(300, win.innerHeight - 140))}px`;
    } else if (tries > 0) {
      fitPanel(frame, tries - 1);
    }
  }, 50);
}

const SITE = "https://p4inz-code.github.io/painz-browser/";

// The About window. Firefox's own text says there who makes the browser, how it is updated and where to give money. None
// of that is true for Painz, so those lines go, and Painz's version and links take their place.
export function dressAboutWindow(win) {
  const doc = win.document;
  const get = id => doc.getElementById(id);
  for (const id of ["release", "distribution", "distributionId", "updateDeck", "updateIcon", "currentChannelText", "communityDesc", "contributeDesc", "submit-feedback", "aboutDialogHelpLink", "releasenotes", "trademark"]) {
    const el = get(id);
    if (el) {
      el.hidden = true;
      el.style.display = "none";
    }
  }
  const line = text => {
    const p = doc.createXULElement("description");
    p.className = "text-blurb";
    p.textContent = text;
    return p;
  };
  const link = (text, href) => {
    const a = doc.createXULElement("label", { is: "text-link" });
    a.className = "bottom-link";
    a.setAttribute("href", href);
    a.textContent = text;
    return a;
  };
  get("version").textContent = `Version ${Services.prefs.getStringPref("painz.version", "")}`;
  get("detailsBox").append(
    line("Made by P4inz Interactive Labs."),
    line(`Built on Firefox ${Services.appinfo.version} by Mozilla and its community. Painz is not made or backed by Mozilla.`),
    line("New versions: Painz settings, About.")
  );
  const bottom = get("bottomBox").querySelector("hbox");
  for (const old of [...bottom.children].slice(1)) {
    old.remove();
  }
  bottom.append(link("Help", SITE + "help.html"), link("Privacy", SITE + "privacy.html"), link("Source code", "https://github.com/p4inz-code/painz-browser"));
}

export class PainzStartup {
  QueryInterface = ChromeUtils.generateQI(["nsIObserver"]);

  observe(subject, topic) {
    if (topic !== "profile-after-change") {
      return;
    }
    try {
      const { AboutNewTab } = ChromeUtils.importESModule("resource:///modules/AboutNewTab.sys.mjs");
      AboutNewTab.newTabURL = START_URL;
    } catch (ex) {
      console.error("Painz could not set the new tab page:", ex);
    }
    try {
      const { PainzTheme } = ChromeUtils.importESModule("resource:///modules/painz/PainzTheme.sys.mjs");
      PainzTheme.init();
    } catch (ex) {
      console.error("Painz could not start the theme engine:", ex);
    }
    try {
      const { PainzStatus } = ChromeUtils.importESModule("resource:///modules/painz/PainzStatus.sys.mjs");
      Services.obs.addObserver({ observe: win => PainzStatus.attach(win) }, "browser-delayed-startup-finished");
    } catch (ex) {
      console.error("Painz could not add the status bar:", ex);
    }
    try {
      this.addBurn();
    } catch (ex) {
      console.error("Painz could not add the Burn button:", ex);
    }
    Services.obs.addObserver({ observe: win => {
      win.addEventListener("load", () => {
        if (win.location.href === "chrome://browser/content/aboutDialog.xhtml") {
          dressAboutWindow(win);
        }
      }, { once: true });
    } }, "domwindowopened");
    try {
      this.addSettingsButton();
    } catch (ex) {
      console.error("Painz could not add the settings button:", ex);
    }
    try {
      this.addWorkspaces();
    } catch (ex) {
      console.error("Painz could not add the workspaces button:", ex);
    }
    try {
      this.addShield();
    } catch (ex) {
      console.error("Painz could not add the protection button:", ex);
    }
    try {
      ChromeUtils.importESModule("resource:///modules/painz/PainzSearch.sys.mjs").PainzSearch.follow();
    } catch (ex) {
      console.error("Painz could not follow the Tor setting for search:", ex);
    }
    try {
      ChromeUtils.importESModule("resource:///modules/painz/PainzTor.sys.mjs").PainzTor.guard();
    } catch (ex) {
      console.error("Painz could not hold the Tor tabs:", ex);
    }
    // Profiles from before 0.1.0-beta.3 saved a sidebar with the button for tabs from other devices, which need an account.
    const tools = Services.prefs.getStringPref("sidebar.main.tools", "");
    if (/syncedtabs/.test(tools)) {
      Services.prefs.setStringPref("sidebar.main.tools", tools.split(",").filter(t => t !== "syncedtabs").join(","));
    }
    // The Tor buttons come as soon as the feature is switched on. They go away at the next start after it is switched off.
    Services.prefs.addObserver("painz.tor.enabled", () => this.startTorFeature());
    this.startTorFeature();
    this.applySetupChoices().catch(ex => console.error("Painz could not apply the setup choices:", ex));
    try {
      ChromeUtils.importESModule("resource:///modules/painz/PainzUpdate.sys.mjs").PainzUpdate.init();
    } catch (ex) {
      console.error("Painz could not start the update check:", ex);
    }
  }

  startTorFeature() {
    if (this.torStarted || !Services.prefs.getBoolPref("painz.tor.enabled", false)) {
      return;
    }
    this.torStarted = true;
    try {
      this.addTor();
      ChromeUtils.importESModule("resource:///modules/painz/PainzOnion.sys.mjs").PainzOnion.init();
    } catch (ex) {
      console.error("Painz could not add the Tor window button:", ex);
    }
  }

  // The choices made in setup that belong to the profile (Tor features, default browser) are kept in the install record,
  // because no profile is open during setup. They are applied once per profile and then left to the person.
  async applySetupChoices() {
    if (Services.prefs.getBoolPref("painz.setup.choicesApplied", false)) {
      return;
    }
    const file = PathUtils.join(Services.dirsvc.get("GreD", Ci.nsIFile).path, "painz-install.json");
    const record = (await IOUtils.exists(file)) ? await IOUtils.readJSON(file) : null;
    Services.prefs.setBoolPref("painz.setup.choicesApplied", true);
    if (!record?.choices) {
      return;
    }
    if (record.choices.tor && !Services.prefs.getBoolPref("painz.tor.enabled", false)) {
      Services.prefs.setBoolPref("painz.tor.enabled", true);
    }
    if (record.choices.makeDefault) {
      // Windows 10 and 11 let only the person choose the default browser, so this opens Windows' own page for it.
      const { ShellService } = ChromeUtils.importESModule("moz-src:///browser/components/shell/ShellService.sys.mjs");
      await ShellService.setDefaultBrowser(false);
    }
  }

  // A button for Painz's own settings page: theme, tab layout, default protection level and the Tor switch.
  addSettingsButton() {
    const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
    CustomizableUI.createWidget({
      id: "painz-settings-button",
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "Painz settings",
      tooltiptext: "Painz settings",
      localized: false,
      onCommand(event) {
        const win = event.target.documentGlobal;
        win.gBrowser.selectedTab = win.gBrowser.addTrustedTab("chrome://browser/content/painz/settings.html");
      },
    });
  }

  // The workspaces button and its panel (milestone 2.5): containers with a name, a colour and a clear way to open a tab in one.
  addWorkspaces() {
    const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
    CustomizableUI.createWidget({
      id: "painz-workspaces-button",
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "Workspaces",
      tooltiptext: "Workspaces keep cookies and logins apart",
      localized: false,
      onCommand(event) {
        const win = event.target.documentGlobal;
        const doc = win.document;
        let panel = doc.getElementById("painz-workspaces-panel");
        if (!panel) {
          panel = doc.createXULElement("panel");
          panel.id = "painz-workspaces-panel";
          panel.setAttribute("type", "arrow");
          panel.setAttribute("role", "dialog");
          panel.setAttribute("aria-label", "Workspaces");
          doc.getElementById("mainPopupSet").appendChild(panel);
        }
        panel.replaceChildren();
        const frame = doc.createElementNS("http://www.w3.org/1999/xhtml", "iframe");
        frame.setAttribute("src", "chrome://browser/content/painz/workspaces.html");
        fitPanel(frame);
        frame.style.width = "340px";
        frame.style.height = "420px";
        frame.style.border = "0";
        panel.appendChild(frame);
        panel.openPopup(event.target, "bottomright topright");
      },
    });
  }

  // The protection button and its panel (milestone 3.1): the level for the site in the current tab.
  addShield() {
    const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
    CustomizableUI.createWidget({
      id: "painz-shield-button",
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "Protection",
      tooltiptext: "Protection level for this site",
      localized: false,
      onCommand(event) {
        const win = event.target.documentGlobal;
        const doc = win.document;
        let panel = doc.getElementById("painz-shield-panel");
        if (!panel) {
          panel = doc.createXULElement("panel");
          panel.id = "painz-shield-panel";
          panel.setAttribute("type", "arrow");
          panel.setAttribute("role", "dialog");
          panel.setAttribute("aria-label", "Protection for this site");
          doc.getElementById("mainPopupSet").appendChild(panel);
        }
        // Rebuilt on every open, so it always reads the current tab's site.
        panel.replaceChildren();
        const frame = doc.createElementNS("http://www.w3.org/1999/xhtml", "iframe");
        frame.setAttribute("src", "chrome://browser/content/painz/shield.html");
        fitPanel(frame);
        frame.style.width = "340px";
        frame.style.height = "380px";
        frame.style.border = "0";
        panel.appendChild(frame);
        panel.openPopup(event.target, "bottomright topright");
      },
    });
  }

  // First start only: one tab with the first-run page (milestone 4.5). The answers are applied when the person finishes.
  maybeFirstRun(win) {
    if (Services.prefs.getBoolPref("painz.firstrun.done", false) || this.firstRunShown) {
      return;
    }
    this.firstRunShown = true;
    // The address bar stays empty on this page, as on a new tab, instead of showing an internal address.
    win.gInitialPages?.push("chrome://browser/content/painz/setup.html");
    win.gBrowser.selectedTab = win.gBrowser.addTrustedTab("chrome://browser/content/painz/setup.html?flow=first");
  }

  // The Tor button turns the tab in front into a Tor tab. In a Tor tab it shows the circuit. Only when the person has turned the Tor feature on (milestone 3.8).
  addTor() {
    const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
    const { PainzTor } = ChromeUtils.importESModule("resource:///modules/painz/PainzTor.sys.mjs");
    const showCircuit = event => {
      const win = event.target.documentGlobal;
      const doc = win.document;
      let panel = doc.getElementById("painz-tor-circuit-panel");
      if (!panel) {
        panel = doc.createXULElement("panel");
        panel.id = "painz-tor-circuit-panel";
        panel.setAttribute("type", "arrow");
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-label", "Tor circuit for this site");
        doc.getElementById("mainPopupSet").appendChild(panel);
      }
      panel.replaceChildren();
      const frame = doc.createElementNS("http://www.w3.org/1999/xhtml", "iframe");
      frame.setAttribute("src", "chrome://browser/content/painz/circuit.html");
      fitPanel(frame);
      frame.style.width = "340px";
      frame.style.height = "420px";
      frame.style.border = "0";
      panel.appendChild(frame);
      panel.openPopup(event.target, "bottomright topright");
    };
    CustomizableUI.createWidget({
      id: "painz-tor-button",
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "Tor",
      tooltiptext: "Use Tor in this tab",
      localized: false,
      onCommand(event) {
        const win = event.target.documentGlobal;
        if (PainzTor.isTorTab(win.gBrowser.selectedTab)) {
          showCircuit(event);
        } else {
          PainzTor.useTor(win);
        }
      },
    });
    // The circuit panel (milestone 3.9): which relays this site's Tor circuit uses, and a new circuit for it.
    CustomizableUI.createWidget({
      id: "painz-tor-circuit-button",
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "Tor circuit",
      tooltiptext: "Tor circuit for this site",
      localized: false,
      onCommand: showCircuit,
    });
    CustomizableUI.createWidget({
      id: "painz-tor-newid-button",
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "New identity",
      tooltiptext: "New Tor identity: closes Tor tabs, forgets their data and builds new circuits",
      localized: false,
      onCommand(event) {
        PainzTor.newIdentity(event.target.documentGlobal);
      },
    });
  }

  // The Burn button in the toolbar and Alt+B in every browser window (milestone 3.2).
  addBurn() {
    const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
    const { PainzBurn } = ChromeUtils.importESModule("resource:///modules/painz/PainzBurn.sys.mjs");
    CustomizableUI.createWidget({
      id: "painz-burn-button",
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "Burn",
      tooltiptext: "Burn: erase tabs, history, cookies and cache (Alt+B)",
      localized: false,
      onCommand(event) {
        PainzBurn.openDialog(event.target.documentGlobal);
      },
    });
    Services.obs.addObserver({ observe: subject => {
      const win = subject;
      this.maybeFirstRun(win);
      win.addEventListener("keydown", e => {
        if (e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && e.code === "KeyB") {
          e.preventDefault();
          PainzBurn.openDialog(win);
        } else if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === "KeyK") {
          e.preventDefault();
          ChromeUtils.importESModule("resource:///modules/painz/PainzPalette.sys.mjs").PainzPalette.open(win);
        } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === "Delete") {
          // The key Chrome uses for clearing browsing data opens Burn, so the habit carries over.
          e.preventDefault();
          e.stopPropagation();
          PainzBurn.openDialog(win);
        }
      });
      // A pinned tab needs Ctrl+W (or Ctrl+F4) twice within two seconds (decision 56). Captured first, so Firefox's own
      // close key never sees the first press.
      let pinnedArmed = 0;
      win.addEventListener("keydown", e => {
        const closeKey = ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === "KeyW") || (e.ctrlKey && e.code === "F4");
        if (!closeKey || !win.gBrowser.selectedTab.pinned) {
          return;
        }
        if (Date.now() - pinnedArmed < 2000) {
          pinnedArmed = 0;
          return; // the second press: let Firefox close it
        }
        e.preventDefault();
        e.stopPropagation();
        pinnedArmed = Date.now();
        showNote(win, "Pinned tab. Press Ctrl+W again to close it.");
      }, true);
      // ` opens and closes the sidebar, like its own button. Never while typing: a text field that took the key marks it
      // as used, and Painz's own fields (the address bar) are skipped.
      win.addEventListener("keypress", e => {
        if (e.key !== "`" || e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) {
          return;
        }
        const t = e.composedTarget || e.target;
        if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.localName || "") || t.closest?.("#urlbar, .urlbar"))) {
          return;
        }
        e.preventDefault();
        win.SidebarController?.handleToolbarButtonClick();
      });
    } }, "browser-delayed-startup-finished");
  }
}
