; Painz Setup: a thin one-file wrapper (docs/INSTALLER_PLAN.md).
; It never shows an Inno window. It unpacks the browser payload to a temp folder and starts the browser with the setup
; command line. The browser then shows Painz's own setup window (or runs silently), so every pixel is Painz's.
;
; Build:  iscc /DVersion=0.1.0 /DPayload=payload.zip installer\painz.iss
; Silent: painz-Setup-0.1.0.exe /silent [/dir=C:\Folder]      -> exit codes as in docs/ERROR_SYSTEM.md
; Update: painz-Setup-0.1.0.exe /silent /update               -> waits up to 2 minutes for Painz to close, then opens it
;         painz-Setup-0.1.0.exe /uninstall [/silent] [/data=all]

#ifndef Version
  #define Version "0.0.0"
#endif
#ifndef Payload
  #define Payload "payload.zip"
#endif

[Setup]
AppName=Painz Browser
AppVersion={#Version}
AppPublisher=P4inz Interactive Labs
; The Painz disc on the setup file in Explorer and the taskbar (the browser's own icon, 16 to 256 px).
; Without it Windows shows Inno Setup's stock icon.
SetupIconFile=..\ui\branding\painz\firefox.ico
; What Explorer shows under Properties, Details.
VersionInfoCompany=P4inz Interactive Labs
VersionInfoDescription=Painz Browser Setup
VersionInfoProductName=Painz Browser
VersionInfoTextVersion={#Version}
VersionInfoProductTextVersion={#Version}
VersionInfoCopyright=P4inz Interactive Labs
CreateAppDir=no
Uninstallable=no
PrivilegesRequired=lowest
DisableWelcomePage=yes
DisableDirPage=yes
DisableProgramGroupPage=yes
DisableReadyPage=yes
DisableFinishedPage=yes
SetupMutex=PainzSetupMutex
OutputBaseFilename=painz-Setup-{#Version}
Compression=none
SolidCompression=no
ArchitecturesInstallIn64BitMode=x64compatible
ArchitecturesAllowed=x64compatible

[Files]
; Already compressed, so stored as is. Extracted by code below, never copied by Inno.
Source: "{#Payload}"; DestName: "payload.zip"; Flags: dontcopy

[Code]
procedure ExitProcess(uExitCode: UINT); external 'ExitProcess@kernel32.dll stdcall';

function SwitchValue(const Name: String): String;
begin
  Result := ExpandConstant('{param:' + Name + '|}');
end;

function HasSwitch(const Name: String): Boolean;
var
  I: Integer;
begin
  Result := False;
  for I := 1 to ParamCount do
    if CompareText(ParamStr(I), '/' + Name) = 0 then
      Result := True;
end;

{ ExitProcess skips Inno's own clean-up, so everything unpacked (about 600 MB) used to stay in the temp folder after
  every run. The last Painz processes can hold a file for a moment, so it tries for up to 10 seconds. }
procedure CleanAndExit(Code: Integer);
var
  I: Integer;
begin
  for I := 1 to 40 do
  begin
    if DelTree(ExpandConstant('{tmp}'), True, True, True) then
      Break;
    Sleep(250);
  end;
  ExitProcess(Code);
end;

function InitializeSetup(): Boolean;
var
  Work, Exe, Args, Dir: String;
  Code: Integer;
begin
  Result := False;                       { no Inno wizard is ever shown }
  Work := ExpandConstant('{tmp}\painz-setup');
  ForceDirectories(Work);
  ExtractTemporaryFile('payload.zip');
  { tar.exe ships with Windows 10 1803 and later and reads zip files quickly }
  if not Exec(ExpandConstant('{sys}\tar.exe'), '-xf "' + ExpandConstant('{tmp}\payload.zip') + '" -C "' + Work + '"', '', SW_HIDE, ewWaitUntilTerminated, Code) or (Code <> 0) then
    CleanAndExit(5);                     { PZ-HASH-05 family: the payload would not unpack }
  DeleteFile(ExpandConstant('{tmp}\payload.zip'));   { unpacked, and as big as the download }

  Exe := Work + '\painz\painz.exe';
  Dir := SwitchValue('dir');

  if HasSwitch('uninstall') then
    Args := '--painz-setup uninstall'
  else if HasSwitch('silent') or HasSwitch('verysilent') then
    Args := '--painz-setup install'
  else
    Args := '--painz-installer';
  if Dir <> '' then Args := Args + ' --dest "' + Dir + '"';
  if SwitchValue('data') <> '' then Args := Args + ' --data ' + SwitchValue('data');
  if HasSwitch('silent') or HasSwitch('verysilent') then Args := Args + ' --silent';
  if HasSwitch('update') then Args := Args + ' --wait-busy 120 --relaunch';

  { a private profile for the setup run, so it never touches a real profile }
  Args := '-wait-for-browser --no-remote -profile "' + ExpandConstant('{tmp}\painz-setup-profile') + '" ' + Args;

  if not Exec(Exe, Args, Work, SW_SHOW, ewWaitUntilTerminated, Code) then
    Code := 1;
  CleanAndExit(Code);
end;
