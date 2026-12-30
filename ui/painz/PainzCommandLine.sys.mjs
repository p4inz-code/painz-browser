/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Handles:  painz.exe --painz-setup <install|uninstall|doctor> [--dest <folder>] [--data <keep|all>] [--silent]
//           painz.exe --painz-installer            (opens the setup window)
// With --silent no window opens, the action runs, and the exit code is one of docs/ERROR_SYSTEM.md's codes.

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  PainzSetup: "resource:///modules/painz/PainzSetup.sys.mjs",
});

export class PainzCommandLine {
  QueryInterface = ChromeUtils.generateQI(["nsICommandLineHandler"]);

  handle(cmdLine) {
    const action = cmdLine.handleFlagWithParam("painz-setup", false);
    const windowed = cmdLine.handleFlag("painz-installer", false);
    if (!action && !windowed) {
      return;
    }
    cmdLine.preventDefault = true;

    if (windowed && !action) {
      Services.ww.openWindow(
        null,
        "chrome://browser/content/painz/setup.html",
        "_blank",
        "chrome,dialog=no,all,width=860,height=560,centerscreen,resizable=no,titlebar=no",
        null
      );
      return;
    }

    const reportPath = cmdLine.handleFlagWithParam("report", false);
    const note = async text => {
      if (reportPath) {
        try {
          await IOUtils.writeUTF8(reportPath, text + String.fromCharCode(10), { mode: "appendOrCreate" });
        } catch (e) {}
      }
    };
    note(`handler reached: action=${action}`);
    const opts = {
      // No --dest gives null, and a default parameter only replaces undefined, so it is turned into undefined here.
      dest: cmdLine.handleFlagWithParam("dest", false) || undefined,
      data: cmdLine.handleFlagWithParam("data", false) || "keep",
      silent: cmdLine.handleFlag("silent", false),
      // Used by the in-app updater: wait for the running Painz to close, then open the new one.
      waitBusySeconds: Number(cmdLine.handleFlagWithParam("wait-busy", false)) || 0,
      relaunch: cmdLine.handleFlag("relaunch", false),
    };
    // No window opens for a setup action, and Firefox quits when it has no window. Without this the browser shut down
    // in the middle of a long action (an install copies hundreds of megabytes) and the work was cut off.
    Services.startup.enterLastWindowClosingSurvivalArea();
    // Quit comes first. Leaving the survival area with no window open makes Firefox quit by itself with code 0, and the
    // quit after it is then ignored, so every failed setup used to look like a success.
    const finish = code => {
      Services.startup.quit(Ci.nsIAppStartup.eForceQuit, code);
      Services.startup.exitLastWindowClosingSurvivalArea();
    };
    let work;
    try {
      work = lazy.PainzSetup.run(action, opts);
    } catch (err) {
      work = Promise.reject(err);
    }
    work.then(
      async result => {
        console.log("painz-setup:", JSON.stringify(result));
        await note("result: " + JSON.stringify(result));
        finish(result.exit ?? 0);
      },
      async err => {
        console.error("painz-setup failed:", err);
        await note("failed: " + String(err) + " " + (err && err.stack));
        finish(1);
      }
    );
  }

  helpInfo =
    "  --painz-installer                Open the Painz setup window.\n" +
    "  --painz-setup <action>           install, uninstall or doctor, without a window.\n";
}
