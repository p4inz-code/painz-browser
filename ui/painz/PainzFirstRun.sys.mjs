/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The parts of first run that outlive its page. An import can take a minute, and the page is gone long before that, so
// the import runs from here. The page marks first run as finished before it asks for an import: closing Painz during a
// long import used to bring the welcome page back on the next start.

export const PainzFirstRun = {
  running: null,

  // Bookmarks, history and logins from another browser. Never cookies, as the page says.
  importFrom(name) {
    if (!this.running) {
      this.running = this.run(name)
        .catch(ex => {
          console.error("Painz first run: the import did not finish.", ex);
          return "failed";
        })
        .then(result => {
          this.running = null;
          this.tell(result);
          return result;
        });
    }
    return this.running;
  },

  async run(name) {
    const { MigrationUtils } = ChromeUtils.importESModule("resource:///modules/MigrationUtils.sys.mjs");
    const migrator = await MigrationUtils.getMigrator(name);
    if (!migrator) {
      return "nothing";
    }
    const profile = ((await migrator.getSourceProfiles()) || [])[0] || null;
    const types = MigrationUtils.resourceTypes;
    const items = (types.BOOKMARKS | types.HISTORY | types.PASSWORDS) & (await migrator.getMigrateData(profile));
    if (!items) {
      return "nothing";
    }
    await migrator.migrate(items, false, profile);
    return "done";
  },

  // One short note in the newest window, so a finished or failed import is never silent.
  tell(result) {
    const win = Services.wm.getMostRecentWindow("navigator:browser");
    if (!win) {
      return;
    }
    const words = {
      done: "Your bookmarks, history and logins were imported.",
      nothing: "There was nothing to import from that browser.",
      failed: "The import did not finish. Your other choices were saved.",
    };
    ChromeUtils.importESModule("resource:///modules/painz/PainzStartup.sys.mjs").PainzStartup.prototype.note(win, words[result]);
  },
};
