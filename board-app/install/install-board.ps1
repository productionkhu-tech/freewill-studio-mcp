# Freewill board installer (Windows). Delivered by the Freewill Studio MCP connector; the agent saves it to a temp .ps1 and runs it once:
#   powershell -NoProfile -ExecutionPolicy Bypass -File <temp>\fw-install-board.ps1
# What it does (no admin rights, no installer windows):
#   1) Node: uses this PC's node (v20+) if any; otherwise downloads portable Node into ~/.freewill-studio/runtime (pinned version + SHA256).
#   2) ffmpeg: uses this PC's ffmpeg + ffprobe if any; otherwise downloads portable ffmpeg the same way (only ffmpeg.exe / ffprobe.exe are kept).
#   3) Board files: downloads them from GitHub and keeps them only if our ed25519 signature and every file's SHA256 match.
#   4) Registers the board MCP server in Claude Code (user scope) and Codex (GPT app) with absolute paths - no PATH needed.
#   5) If it had to download node/ffmpeg, appends those folders to the END of the user PATH (so other Freewill scripts can use them after an app restart).
# Nothing else is changed. Safe to run again (it repairs / updates). Output is ASCII on purpose (PowerShell 5.1 reads no-BOM scripts as ANSI).
# KEEP THIS FILE ASCII-ONLY.
param(
  [ValidateSet("all", "claude", "codex", "none")] [string]$For = "all",
  [string]$UserHome = $env:USERPROFILE,   # test only: fake home
  [switch]$NoSystem,                       # test only: pretend this PC has no node / ffmpeg
  [switch]$NoPath,                         # do not touch the user PATH
  [string]$Raw = "https://raw.githubusercontent.com/productionkhu-tech/freewill-studio-mcp/main/board-app/",
  [string]$Name = "freewill-board"         # Claude server name; Codex uses the same with '_' (freewill_board)
)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false } catch {}
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch {}

# ---- pins (change together with the SHA256) ----
$PUB = "MCowBQYDK2VwAyEAwBFy75LSFxn2MtAul9JnvTSFfWthCGUox4DSUWUExaw="
$NODE_VER = "24.23.0"
$NODE_SHA = @{ "x64" = "7f8cb5585b380e593928948c25f94dedea987f5f5a8d51fbbf3b2a1511cc8772"; "arm64" = "aae1d7736df4a9ba8d29aa4e15690b067f3444d19c1988ffddc9edfa7e9fc348" }
$FF_VER = "9.1"
$FF_URL = "https://github.com/GyanD/codexffmpeg/releases/download/9.1/ffmpeg-9.1-essentials_build.zip"
$FF_SHA = "b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd"
$NODE_MIN = 20

$FW = Join-Path $UserHome ".freewill-studio"
$RT = Join-Path $FW "runtime"
$APP = Join-Path $FW "board-app"
$STATE = Join-Path $FW "board"
$LOG = Join-Path $STATE "install.log"
$realHome = ($UserHome -eq $env:USERPROFILE)
New-Item -ItemType Directory -Force -Path $RT, $STATE | Out-Null

function Say([string]$s) {
  Write-Output $s
  try { [IO.File]::AppendAllText($LOG, ("{0} {1}`r`n" -f (Get-Date -Format s), $s), (New-Object System.Text.UTF8Encoding $false)) } catch {}
}
function Fail([string]$s) { Say "FREEWILL-BOARD-INSTALL FAIL: $s"; Say "log: $LOG"; exit 1 }
# run a native command without PowerShell turning its stderr into a terminating error
function Run([string]$exe, [string[]]$a) {
  $old = $ErrorActionPreference; $ErrorActionPreference = "Continue"
  try { $o = & $exe @a 2>&1 | ForEach-Object { "$_" } } finally { $ErrorActionPreference = $old }
  return @{ code = $LASTEXITCODE; out = (($o | Out-String).Trim()) }
}
function Fetch([string]$url, [string]$out) {
  $tmp = "$out.part"
  for ($i = 1; $i -le 3; $i++) {
    try { Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $tmp -TimeoutSec 900; Move-Item -LiteralPath $tmp -Destination $out -Force; return }
    catch { if ($i -eq 3) { throw "download failed: $url ($($_.Exception.Message))" }; Start-Sleep -Seconds (2 * $i) }
  }
}
function Sha([string]$p) { return (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }
function Unzip([string]$zip, [string]$dest) {
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  $tar = Join-Path $env:SystemRoot "System32\tar.exe"
  if (Test-Path $tar) { $r = Run $tar @("-xf", $zip, "-C", $dest); if ($r.code -eq 0) { return } }
  Expand-Archive -LiteralPath $zip -DestinationPath $dest -Force
}
function NodeMajor([string]$exe) { $r = Run $exe @("-v"); if ($r.code -eq 0 -and $r.out -match '^v(\d+)\.') { return [int]$Matches[1] }; return 0 }

Say "Freewill board install - home $UserHome"
if ($env:OS -ne "Windows_NT") { Fail "this installer is for Windows" }

# ---- 1) node ----
$node = $null; $nodeNote = ""; $addPath = @()
if (-not $NoSystem) {
  $cands = @()
  $c = Get-Command node -ErrorAction SilentlyContinue | Where-Object { $_.CommandType -eq "Application" } | Select-Object -First 1
  if ($c) { $cands += $c.Source }
  $cands += @("$env:ProgramFiles\nodejs\node.exe", "${env:ProgramFiles(x86)}\nodejs\node.exe", "$env:LOCALAPPDATA\Programs\nodejs\node.exe")
  foreach ($x in $cands) { if ($x -and (Test-Path -LiteralPath $x) -and ((NodeMajor $x) -ge $NODE_MIN)) { $node = $x; $nodeNote = "this PC (v$(NodeMajor $x))"; break } }
}
if (-not $node) {
  $arch = if ($env:PROCESSOR_ARCHITECTURE -eq "ARM64" -or $env:PROCESSOR_ARCHITEW6432 -eq "ARM64") { "arm64" } else { "x64" }
  $dirName = "node-v$NODE_VER-win-$arch"
  $exe = Join-Path (Join-Path $RT $dirName) "node.exe"
  if ((Test-Path -LiteralPath $exe) -and ((NodeMajor $exe) -ge $NODE_MIN)) { $node = $exe; $nodeNote = "downloaded earlier (v$NODE_VER)" }
  else {
    Say "node: not found on this PC - downloading portable Node v$NODE_VER ($arch, about 35 MB) from nodejs.org"
    $zip = Join-Path $RT "$dirName.zip"
    try { Fetch "https://nodejs.org/dist/v$NODE_VER/$dirName.zip" $zip } catch { Fail "$_" }
    $h = Sha $zip
    if ($h -ne $NODE_SHA[$arch]) { Remove-Item -LiteralPath $zip -Force; Fail "node download checksum mismatch ($h) - not used" }
    $tmpDir = Join-Path $RT "_unzip-node-$PID"
    Unzip $zip $tmpDir
    $src = Join-Path $tmpDir $dirName
    if (-not (Test-Path -LiteralPath (Join-Path $src "node.exe"))) { Fail "node zip did not contain $dirName\node.exe" }
    if (Test-Path -LiteralPath (Join-Path $RT $dirName)) { Remove-Item -LiteralPath (Join-Path $RT $dirName) -Recurse -Force }
    Move-Item -LiteralPath $src -Destination (Join-Path $RT $dirName)
    Remove-Item -LiteralPath $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue
    if ((NodeMajor $exe) -lt $NODE_MIN) { Fail "downloaded node does not run" }
    $node = $exe; $nodeNote = "downloaded now (v$NODE_VER)"
  }
  $addPath += (Split-Path $node)
}
Say "node: $node - $nodeNote"

# ---- 2) ffmpeg ----
$ffDir = Join-Path $RT "ffmpeg"
$ff = $null; $ffNote = ""
if (-not $NoSystem) {
  $a = Get-Command ffmpeg -ErrorAction SilentlyContinue | Where-Object { $_.CommandType -eq "Application" } | Select-Object -First 1
  $b = Get-Command ffprobe -ErrorAction SilentlyContinue | Where-Object { $_.CommandType -eq "Application" } | Select-Object -First 1
  if ($a -and $b) { $ff = $a.Source; $ffNote = "this PC" }
}
if (-not $ff) {
  $ffExe = Join-Path $ffDir "ffmpeg.exe"; $fpExe = Join-Path $ffDir "ffprobe.exe"
  if ((Test-Path -LiteralPath $ffExe) -and (Test-Path -LiteralPath $fpExe) -and ((Run $ffExe @("-version")).code -eq 0)) { $ff = $ffExe; $ffNote = "downloaded earlier" }
  else {
    Say "ffmpeg: not found on this PC - downloading portable ffmpeg $FF_VER (about 120 MB) from GitHub (GyanD/codexffmpeg)"
    $zip = Join-Path $RT "ffmpeg-$FF_VER.zip"
    try { Fetch $FF_URL $zip } catch { Fail "$_" }
    $h = Sha $zip
    if ($h -ne $FF_SHA) { Remove-Item -LiteralPath $zip -Force; Fail "ffmpeg download checksum mismatch ($h) - not used" }
    $tmpDir = Join-Path $RT "_unzip-ff-$PID"
    Unzip $zip $tmpDir
    $bin = Get-ChildItem -LiteralPath $tmpDir -Recurse -Filter "ffmpeg.exe" | Select-Object -First 1
    if (-not $bin) { Fail "ffmpeg zip did not contain ffmpeg.exe" }
    New-Item -ItemType Directory -Force -Path $ffDir | Out-Null
    Copy-Item -LiteralPath $bin.FullName -Destination $ffExe -Force
    Copy-Item -LiteralPath (Join-Path $bin.DirectoryName "ffprobe.exe") -Destination $fpExe -Force
    Set-Content -LiteralPath (Join-Path $ffDir "VERSION.txt") -Value "ffmpeg $FF_VER essentials (GyanD/codexffmpeg) sha256 $FF_SHA" -Encoding ASCII
    Remove-Item -LiteralPath $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue
    if ((Run $ffExe @("-version")).code -ne 0) { Fail "downloaded ffmpeg does not run" }
    $ff = $ffExe; $ffNote = "downloaded now ($FF_VER)"
  }
  $addPath += $ffDir
}
Say "ffmpeg: $ff - $ffNote"

# ---- 3) board files (signed) ----
$stage = "$APP.new-$PID"
if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
New-Item -ItemType Directory -Force -Path (Join-Path $stage "board") | Out-Null
try {
  Fetch ($Raw + "board/install.json") (Join-Path $stage "board\install.json")
  $m = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $stage "board\install.json") | ConvertFrom-Json
  foreach ($p in $m.files.PSObject.Properties) {
    $rel = $p.Name
    if ($rel -notmatch '^[A-Za-z0-9_.-]+(/[A-Za-z0-9_.-]+)*$' -or $rel -match '\.\.') { throw "bad file name in install.json: $rel" }
    $out = Join-Path $stage ($rel -replace '/', '\')
    New-Item -ItemType Directory -Force -Path (Split-Path $out) | Out-Null
    Fetch ($Raw + $rel) $out
  }
} catch { Fail "board files: $_" }
$verify = @'
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const [dir, pub] = process.argv.slice(2);
const m = JSON.parse(fs.readFileSync(path.join(dir, "board", "install.json"), "utf8"));
const text = `freewill-install\n${m.seq}\n` + Object.keys(m.files).sort().map((k) => `${k} ${m.files[k]}`).join("\n");
const ok = crypto.verify(null, Buffer.from(text), crypto.createPublicKey({ key: Buffer.from(pub, "base64"), format: "der", type: "spki" }), Buffer.from(String(m.sig), "base64"));
if (!ok) { console.log("BAD signature"); process.exit(3); }
for (const [k, h] of Object.entries(m.files)) {
  const b = fs.readFileSync(path.join(dir, ...k.split("/")));
  if (crypto.createHash("sha256").update(b).digest("hex") !== h) { console.log("BAD file " + k); process.exit(4); }
}
console.log("OK " + m.seq + " " + Object.keys(m.files).length);
'@
$vf = Join-Path $env:TEMP "fw-board-verify-$PID.mjs"
[IO.File]::WriteAllText($vf, $verify, (New-Object System.Text.UTF8Encoding $false))
$r = Run $node @($vf, $stage, $PUB)
Remove-Item -LiteralPath $vf -Force -ErrorAction SilentlyContinue
if ($r.code -ne 0) { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue; Fail "board files failed the signature check ($($r.out)) - not installed (GitHub may still be updating; try again in 5 minutes)" }
$seq = ($r.out -split ' ')[1]
if (Test-Path -LiteralPath $APP) {
  $old = "$APP.old-$PID"
  try { Move-Item -LiteralPath $APP -Destination $old; Move-Item -LiteralPath $stage -Destination $APP; Remove-Item -LiteralPath $old -Recurse -Force -ErrorAction SilentlyContinue }
  catch {
    if ((Test-Path -LiteralPath $old) -and -not (Test-Path -LiteralPath $APP)) { Move-Item -LiteralPath $old -Destination $APP }
    Copy-Item -Path (Join-Path $stage "*") -Destination $APP -Recurse -Force; Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
  }
} else { Move-Item -LiteralPath $stage -Destination $APP }
$server = Join-Path $APP "board\server.mjs"
Say "board: $APP (signed set $seq)"

# ---- self test: start the board server once and ask for its tools ----
$probe = @'
import { spawn } from "node:child_process";
const [server] = process.argv.slice(2);
const p = spawn(process.execPath, [server], { stdio: ["pipe", "pipe", "ignore"], windowsHide: true });
let buf = ""; const done = (c, s) => { console.log(s); try { p.kill(); } catch {}; process.exit(c); };
setTimeout(() => done(5, "TIMEOUT"), 20000);
p.stdout.on("data", (d) => { buf += d; for (const line of buf.split("\n")) { try { const m = JSON.parse(line); if (m.id === 2) { const t = (m.result?.tools || []).map((x) => x.name); done(t.includes("freewill_board") ? 0 : 6, "TOOLS " + t.join(",")); } } catch {} } });
p.on("exit", (c) => done(7, "EXIT " + c));
p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "freewill-install-check", version: "1" } } }) + "\n");
p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }) + "\n");
'@
$pf = Join-Path $env:TEMP "fw-board-probe-$PID.mjs"
[IO.File]::WriteAllText($pf, $probe, (New-Object System.Text.UTF8Encoding $false))
$r = Run $node @($pf, $server)
Remove-Item -LiteralPath $pf -Force -ErrorAction SilentlyContinue
if ($r.code -ne 0) { Fail "board server did not start ($($r.out))" }
Say "self test: board server starts - $($r.out)"

# ---- 4) register in Claude / Codex ----
$done = @()
function FindClaude {
  $c = Get-Command claude -ErrorAction SilentlyContinue | Where-Object { $_.CommandType -eq "Application" } | Select-Object -First 1
  if ($c) { return $c.Source }
  $g = Get-ChildItem -Path "$env:LOCALAPPDATA\Claude-Data\*\claude-code\*\*\claude.exe", "$env:LOCALAPPDATA\Claude-Data\*\claude-code\*\claude.exe", "$env:APPDATA\Claude\claude-code\*\*\claude.exe", "$env:APPDATA\Claude\claude-code\*\claude.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($g) { return $g.FullName }; return $null
}
function FindCodex {
  if ($env:CODEX_CLI_PATH -and (Test-Path -LiteralPath $env:CODEX_CLI_PATH)) { return $env:CODEX_CLI_PATH }
  $c = Get-Command codex -ErrorAction SilentlyContinue | Where-Object { $_.CommandType -eq "Application" } | Select-Object -First 1
  if ($c) { return $c.Source }
  $g = Get-ChildItem -Path "$env:LOCALAPPDATA\OpenAI\Codex\bin\*\codex.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($g) { return $g.FullName }; return $null
}
if ($For -eq "all" -or $For -eq "claude") {
  $cl = FindClaude
  if (-not $cl) { Say "claude: Claude Code not found on this PC - skipped" }
  else {
    $null = Run $cl @("mcp", "remove", "-s", "user", $Name)
    $r = Run $cl @("mcp", "add", "-s", "user", $Name, "--", $node, $server)
    if ($r.code -ne 0) { Say "claude: register FAILED - $($r.out)" } else { Say "claude: registered '$Name' (user scope) -> open a NEW chat (no app restart needed)"; $done += "claude" }
  }
}
if ($For -eq "all" -or $For -eq "codex") {
  $cx = FindCodex
  if (-not $cx) { Say "codex: Codex (GPT app) not found on this PC - skipped" }
  else {
    $cn = $Name -replace '-', '_'
    $codexHome = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $UserHome ".codex" }
    $cfg = Join-Path $codexHome "config.toml"
    if (Test-Path -LiteralPath $cfg) { Copy-Item -LiteralPath $cfg -Destination "$cfg.bak-board-$(Get-Date -Format yyyyMMdd-HHmmss)" -Force }
    $r = Run $cx @("mcp", "add", $cn, "--", $node, $server)
    if ($r.code -ne 0) { Say "codex: register FAILED - $($r.out)" }
    else {
      # timeouts (codex mcp add has no flags for them): insert right under our table header
      try {
        $t = [IO.File]::ReadAllText($cfg)
        $hdr = "[mcp_servers.$cn]"
        $i = $t.IndexOf($hdr)
        if ($i -ge 0) {
          $nl = if ($t.Contains("`r`n")) { "`r`n" } else { "`n" }
          $end = $t.IndexOf($nl, $i); if ($end -lt 0) { $t += $nl; $end = $t.IndexOf($nl, $i) }
          $next = $t.IndexOf("$nl[", $end); $block = if ($next -ge 0) { $t.Substring($end, $next - $end) } else { $t.Substring($end) }
          if ($block -notmatch 'tool_timeout_sec') {
            $t = $t.Insert($end + $nl.Length, "startup_timeout_sec = 30$nl" + "tool_timeout_sec = 180$nl")
            [IO.File]::WriteAllText($cfg, $t, (New-Object System.Text.UTF8Encoding $false))
          }
        }
      } catch { Say "codex: could not add timeouts ($_) - board still works" }
      Say "codex: registered '$cn' -> quit the GPT (Codex) app once from the tray, reopen it, then open a NEW chat"; $done += "codex"
    }
  }
}

# ---- 5) PATH (only for what we downloaded, appended at the END so existing tools keep priority) ----
if ($addPath.Count -and $realHome -and -not $NoPath) {
  try {
    $k = Get-Item -LiteralPath "HKCU:\Environment"
    $cur = [string]$k.GetValue("Path", "", "DoNotExpandEnvironmentNames")
    $parts = @($cur -split ';' | Where-Object { $_ })
    $new = @($addPath | Where-Object { $parts -notcontains $_ })
    if ($new.Count) {
      Set-ItemProperty -LiteralPath "HKCU:\Environment" -Name "Path" -Value ((@($parts) + $new) -join ';') -Type ExpandString
      [Environment]::SetEnvironmentVariable("FREEWILL_STUDIO_HOME", $FW, "User")   # also tells running programs that the environment changed
      Say "path: added to the end of the user PATH: $($new -join '; ') (other apps see it after they restart)"
    }
  } catch { Say "path: could not update the user PATH ($_) - board still works" }
}

Say "FREEWILL-BOARD-INSTALL OK"
Say "registered: $(if ($done.Count) { $done -join ', ' } else { 'none' })"
Say "node: $node"
Say "ffmpeg: $ff"
Say "board: $APP (set $seq)"
exit 0
