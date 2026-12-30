# How to download and check a release

The easy way is the [download centre](https://p4inz-code.github.io/painz-browser/download.html). It picks the file for your system and shows its SHA-256. This page is for downloading straight from GitHub.

| Your system | File to take |
|---|---|
| Windows 10 or 11 | `painz-Setup-<version>.exe` |
| Windows, no setup | the `.zip` that ends in `win-x86_64.zip` |
| Linux | `painz-browser-<version>-linux-x86_64.AppImage` |
| Linux, no AppImage | the `.tar.xz` that ends in `linux-x86_64.tar.xz` |

Files that end in `.sha256` hold the checksum of the file with the same name. "Source code" is made by GitHub and is not the browser.

## Check it

Drop the file into the [hash checker](https://p4inz-code.github.io/painz-browser/verify.html). It works in your browser and uploads nothing. To check without the website:

```
Get-FileHash .\painz-Setup-<version>.exe          (Windows, in PowerShell)
sha256sum -c painz-browser-<version>-linux-x86_64.AppImage.sha256     (Linux)
```

If the result differs from the published SHA-256, do not run the file. Delete it and download it again.

## Start it

- On Windows, open the setup. Windows warns that the publisher is unknown, because Painz is not code signed. Choose More info, then Run anyway.
- On Linux, run `chmod +x` on the AppImage and start it.

Something wrong? Use the [bug form](https://github.com/p4inz-code/painz-browser/issues/new?template=beta_bug.yml).
