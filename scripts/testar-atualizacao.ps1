# Teste de atualizacao de ponta a ponta: prova que um utilizador na versao
# antiga RECEBE e INSTALA a nova.
#
# Porque existe: o verificar-release.mjs prova que os tres ficheiros publicos
# estao certos (assets, sha512, latest.yml, tag no main, x64), mas nao prova que
# o auto-update funcione - um latest.yml correcto a apontar para uma build que
# nao arranca passava naquelas verificacoes. Este script e' a unica prova real.
#
# Correr uma vez por ciclo, no desktop x86:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/testar-atualizacao.ps1
#   ... -InstalarSozinho    (sem esperar pelo clique em "Reiniciar e atualizar")
#
# O que faz: descarrega o instalador da versao antiga do GitHub e confere o
# sha512 publicado -> instala-o (ou usa a que ja' esta) -> abre a app -> espera
# que o auto-update descarregue a nova e confere o sha512 do ficheiro que ficou
# no cache do updater -> instala -> confirma a versao do MEIDA.exe e que
# /api/health responde 200.
#
# 100% ASCII: o PowerShell 5.1 le .ps1 sem BOM como ANSI e os acentos viram
# "?". Nao acrescentar caracteres fora do ASCII, nem BOM.

param(
  [string]$VersaoAntiga = "1.7.9",
  [switch]$InstalarSozinho
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Repo = "boda07/meida"
$Pasta = Join-Path $env:TEMP "meida-teste-atualizacao"
$Descargas = Join-Path $Pasta "descargas"
$ok = 0
$falhou = 0

function Secao($t) {
  Write-Output ""
  Write-Output ("=" * 66)
  Write-Output $t
  Write-Output ("=" * 66)
}
function Info($t) { Write-Output ("  " + $t) }
function Ok($t) { $script:ok++; Write-Output ("  OK    " + $t) }
function Falhou($t) { $script:falhou++; Write-Output ("  FALHA " + $t) }
function Morre($t) {
  Write-Output ""
  Write-Output ("XX  " + $t)
  exit 1
}

# YAML a mao: as chaves que interessam estao na coluna 0, excepto o `size`, que
# so' aparece indentado dentro de `files:`.
function LerLatest {
  param([string]$versao)
  $url = if ($versao) {
    "https://github.com/$Repo/releases/download/v$versao/latest.yml"
  } else {
    "https://github.com/$Repo/releases/latest/download/latest.yml"
  }
  $cli = New-Object System.Net.WebClient
  try {
    $txt = $cli.DownloadString($url)
  } catch {
    Morre ("nao consegui ler " + $url + " -> " + $_.Exception.Message)
  } finally {
    $cli.Dispose()
  }
  $r = [pscustomobject]@{
    Versao   = ([regex]::Match($txt, '(?m)^version:\s*(\S+)')).Groups[1].Value
    Ficheiro = ([regex]::Match($txt, '(?m)^path:\s*(\S+)')).Groups[1].Value
    Sha512   = ([regex]::Match($txt, '(?m)^sha512:\s*(\S+)')).Groups[1].Value
    Tamanho  = [int64]([regex]::Match($txt, '(?m)^\s*size:\s*(\d+)')).Groups[1].Value
  }
  if (-not $r.Versao -or -not $r.Sha512 -or $r.Tamanho -le 0) {
    Morre ("latest.yml invalido (sem version/sha512/size): " + $url)
  }
  return $r
}

function Sha512De {
  param([string]$ficheiro)
  $sha = [System.Security.Cryptography.SHA512]::Create()
  $fs = [System.IO.File]::OpenRead($ficheiro)
  try {
    return [Convert]::ToBase64String($sha.ComputeHash($fs))
  } finally {
    $fs.Dispose()
    $sha.Dispose()
  }
}

# ProductVersion e' o campo que o electron-builder preenche com a versao; as
# vezes vem "1.8.0.0" e as vezes "1.8.0", por isso compara-se por prefixo.
function VersaoDe {
  param([string]$exe)
  if (-not (Test-Path $exe)) { return "" }
  $i = (Get-Item $exe).VersionInfo
  if ($i.ProductVersion) { return $i.ProductVersion.Trim() }
  return $i.FileVersion.Trim()
}

function VersaoBate {
  param([string]$obtida, [string]$esperada)
  if (-not $obtida) { return $false }
  return $obtida -eq $esperada -or $obtida -like ($esperada + ".*")
}

# A pasta vem do registo (o electron-builder grava InstallLocation). As duas
# pastas habituais ficam como rede de seguranca.
function InstalacaoExistente {
  $onde = $null
  $chave = Get-ChildItem "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall" -ErrorAction SilentlyContinue |
    Where-Object { (Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue).DisplayName -match "MEIDA" } |
    Select-Object -First 1
  if ($chave) { $onde = (Get-ItemProperty $chave.PSPath).InstallLocation }
  if (-not $onde) {
    foreach ($c in @(
        (Join-Path $env:LOCALAPPDATA "Programs\streamapp"),
        (Join-Path $env:LOCALAPPDATA "Programs\MEIDA")
      )) {
      if (Test-Path (Join-Path $c "MEIDA.exe")) { $onde = $c; break }
    }
  }
  if (-not $onde) { return $null }
  return [pscustomobject]@{ Onde = $onde; Versao = (VersaoDe (Join-Path $onde "MEIDA.exe")) }
}

# O que o updater ja' descarregou. O nome da pasta varia com o nome da app
# (aqui "streamapp-updater"), por isso procura-se em todas as "*-updater".
function FicheirosDoUpdater {
  $res = @()
  # `Get-ChildItem "C:\...\*-updater" -Recurse -File -Filter ...` devolve ZERO no
  # PowerShell 5.1: o wildcard no -Path e' resolvido antes do -File, as pastas
  # saem e o que esta' la' dentro nunca e' visitado. Enumerar as pastas primeiro.
  $dirs = @(Get-ChildItem $env:LOCALAPPDATA -Directory -Filter "*-updater" -ErrorAction SilentlyContinue)
  foreach ($d in $dirs) {
    $res += @(Get-ChildItem $d.FullName -Recurse -File -Filter "MEIDA-Setup-*.exe" -ErrorAction SilentlyContinue)
  }
  return @($res | Sort-Object FullName -Unique)
}

function BytesDe {
  param([string]$ficheiro)
  if (Test-Path $ficheiro) { return (Get-Item $ficheiro).Length }
  return 0
}

function FecharApp {
  param([string]$onde)
  $n = 0
  foreach ($p in @(Get-Process -Name "MEIDA" -ErrorAction SilentlyContinue)) {
    try {
      if ($p.Path -and $p.Path.StartsWith($onde, [StringComparison]::OrdinalIgnoreCase)) {
        $p.Kill()
        $n++
      }
    } catch {
      # processo de outro utilizador: nao e' este
    }
  }
  if ($n -gt 0) { Start-Sleep -Seconds 3 }
  return $n
}

# ---------------------------------------------------------------------------
# 0. Estado da maquina
# ---------------------------------------------------------------------------
Secao "0. Ambiente"
$os = Get-CimInstance Win32_OperatingSystem
Info ("Windows   : " + $os.Caption + " " + $os.OSArchitecture)
Info ("PowerShell: " + $PSVersionTable.PSVersion.ToString())

$app = InstalacaoExistente
if ($app) { Info ("MEIDA     : " + $app.Onde + " (versao " + $app.Versao + ")") }
else { Info "MEIDA     : nao instalada" }

if (Get-Process -Name "MEIDA" -ErrorAction SilentlyContinue) {
  Morre "a MEIDA esta aberta. Fecha-a e volta a correr (a copia de teste usa o mesmo perfil e a mesma tranca de instancia)."
}
# Duas execucoes ao mesmo tempo = dois instaladores a competir pelos ficheiros.
# Ja' aconteceu e a versao final nao era a de nenhum dos dois.
$instaladores = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like "MEIDA-Setup-*" })
if ($instaladores.Count -gt 0) {
  Morre ("ja' ha' um instalador a correr (PID " + (($instaladores | ForEach-Object { $_.Id }) -join ", ") + "). Espera que termine.")
}

$antigo = LerLatest $VersaoAntiga
$novo = LerLatest ""
Ok ("latest.yml da v" + $antigo.Versao + " lido do GitHub")
Ok ("latest.yml da v" + $novo.Versao + " (a publicada) lido do GitHub")
if ($antigo.Versao -ne $VersaoAntiga) { Falhou ("pedi a v" + $VersaoAntiga + " e o GitHub devolveu a v" + $antigo.Versao) }
foreach ($v in @($antigo, $novo)) {
  if ($v.Ficheiro -ne ("MEIDA-Setup-" + $v.Versao + ".exe")) { Falhou ("o path nao usa tracos: " + $v.Ficheiro) }
}
if ($novo.Versao -eq $antigo.Versao) { Morre "a versao publicada ja' e' a que se ia instalar: nao ha atualizacao para testar." }

# Uma instalacao de outra versao nao serve: o teste e' "da antiga para a nova".
if ($app -and -not (VersaoBate $app.Versao $VersaoAntiga)) {
  Morre ("ha' a v" + $app.Versao + " instalada em " + $app.Onde + ", nao a v" + $VersaoAntiga + ".`n" +
    "     Desinstala-a e volta a correr, ou corre num PC sem a app. Nao se instala por cima de proposito.")
}

# ---------------------------------------------------------------------------
# 1. O instalador antigo, vindo do GitHub
# ---------------------------------------------------------------------------
Secao "1. Instalador da v$($antigo.Versao)"
New-Item -ItemType Directory -Force -Path $Descargas | Out-Null
$exeAntigo = Join-Path $Descargas $antigo.Ficheiro
$urlAntigo = "https://github.com/$Repo/releases/download/v$($antigo.Versao)/$($antigo.Ficheiro)"

if ((Test-Path $exeAntigo) -and ((Sha512De $exeAntigo) -eq $antigo.Sha512)) {
  Ok ("ja' estava descarregado e confere: " + $exeAntigo)
} else {
  Info ("a descarregar " + $antigo.Ficheiro + " (" + [math]::Round($antigo.Tamanho / 1MB, 1) + " MB)")
  $parcial = $exeAntigo + ".parcial"
  $cli = New-Object System.Net.WebClient
  try { $cli.DownloadFile($urlAntigo, $parcial) }
  catch { Morre ("descarregamento falhou: " + $_.Exception.Message) }
  finally { $cli.Dispose() }
  Move-Item -Force $parcial $exeAntigo
}
if ((BytesDe $exeAntigo) -eq $antigo.Tamanho) { Ok ("tamanho certo: " + $antigo.Tamanho + " bytes") }
else { Falhou ("tamanho " + (BytesDe $exeAntigo) + " != " + $antigo.Tamanho + " do latest.yml") }
if ((Sha512De $exeAntigo) -eq $antigo.Sha512) { Ok "sha512 do instalador confere com o publicado" }
else { Morre "o sha512 do instalador nao confere: o que esta' no GitHub nao e' o que o latest.yml diz." }

# ---------------------------------------------------------------------------
# 2. Instalar (ou reutilizar) a versao antiga
# ---------------------------------------------------------------------------
Secao "2. v$($antigo.Versao) instalada e a correr"
if ($app) {
  Ok ("a usar a instalacao existente: " + $app.Onde)
} else {
  Info "a instalar em silencio"
  $pr = Start-Process -FilePath $exeAntigo -ArgumentList "/S" -PassThru
  if (-not $pr.WaitForExit(300000)) { Morre "o instalador nao terminou em 5 minutos" }
  if ($pr.ExitCode -ne 0) { Morre ("o instalador saiu com codigo " + $pr.ExitCode) }
  $app = InstalacaoExistente
  if (-not $app) {
    Morre ("o instalador diz que correu mas nao deixou instalacao. Antes de culpar o instalador, corre" +
      " scripts/diag-instalacao.ps1 (Smart App Control, Defender, arquitectura).")
  }
  if (-not (VersaoBate $app.Versao $VersaoAntiga)) {
    Morre ("o MEIDA.exe instalado reporta '" + $app.Versao + "', esperava " + $VersaoAntiga + ".")
  }
  Ok ("instalada em " + $app.Onde + " (" + $app.Versao + ")")
}

# Sem isto o "recebeu" de agora nao provava nada: podia ser uma copia da
# execucao anterior a espera no cache.
foreach ($f in @(FicheirosDoUpdater)) {
  if ($f.Name -eq $novo.Ficheiro) {
    Info ("a apagar uma copia antiga do cache do updater: " + $f.FullName)
    Remove-Item $f.FullName -Force -ErrorAction SilentlyContinue
  }
}

$exeApp = Join-Path $app.Onde "MEIDA.exe"
Start-Process -FilePath $exeApp | Out-Null
Start-Sleep -Seconds 5
if (-not (Get-Process -Name "MEIDA" -ErrorAction SilentlyContinue)) {
  Morre "a app fechou-se logo ao abrir. Ve os registos em %APPDATA%."
}
Ok "a app esta' aberta"

# ---------------------------------------------------------------------------
# 3. A app descarrega a versao nova sozinha ("recebe")
# ---------------------------------------------------------------------------
Secao "3. Recebe a v$($novo.Versao)"
Info ("a esperar o auto-update, ate 15 min (" + [math]::Round($novo.Tamanho / 1MB, 1) + " MB)")
$limite = (Get-Date).AddMinutes(15)
$recebido = $null
$maior = 0
$ultimoAviso = Get-Date
while ((Get-Date) -lt $limite) {
  $cand = @(FicheirosDoUpdater) | Where-Object { $_.Name -eq $novo.Ficheiro } | Select-Object -First 1
  if ($cand) {
    if ($cand.Length -gt $maior) { $maior = $cand.Length }
    if ($cand.Length -eq $novo.Tamanho) {
      Start-Sleep -Seconds 2
      if ((BytesDe $cand.FullName) -eq $novo.Tamanho) { $recebido = $cand; break }
    }
  }
  if (((Get-Date) - $ultimoAviso).TotalSeconds -ge 15) {
    Info ("  ... " + [math]::Round($maior / 1MB, 1) + " de " + [math]::Round($novo.Tamanho / 1MB, 1) + " MB")
    $ultimoAviso = Get-Date
  }
  Start-Sleep -Seconds 2
}
if (-not $recebido) {
  Morre ("em 15 min a app nao descarregou a v" + $novo.Versao + ".`n" +
    "     Ve a janela do MEIDA e a pasta " + $env:LOCALAPPDATA + "\*-updater. Um erro do updater aparece" +
    " na consola, nao na interface.")
}
Ok ("recebeu: " + $recebido.FullName)
if ((Sha512De $recebido.FullName) -eq $novo.Sha512) {
  Ok ("o ficheiro que o updater descarregou confere com o sha512 publicado da v" + $novo.Versao)
} else {
  Morre "o updater descarregou um ficheiro que NAO confere com o latest.yml publicado."
}

# ---------------------------------------------------------------------------
# 4. Instalar a nova ("instala")
# ---------------------------------------------------------------------------
Secao "4. Instala a v$($novo.Versao)"
if ($InstalarSozinho) {
  # O instalador nao substitui o MEIDA.exe com a app aberta (o backend e' outro
  # processo do mesmo .exe, e o NSIS falha a meio). Fecha-se antes.
  $n = FecharApp $app.Onde
  if ($n -gt 0) { Info ("app fechada antes do instalador (" + $n + " processo(s))") }
  Info "a correr o instalador recebido em silencio"
  $pr = Start-Process -FilePath $recebido.FullName -ArgumentList "/S" -PassThru
  if (-not $pr.WaitForExit(300000)) { Morre "o instalador novo nao terminou em 5 minutos" }
  if ($pr.ExitCode -ne 0) { Morre ("o instalador novo saiu com codigo " + $pr.ExitCode) }
} else {
  Write-Output ""
  Write-Output "  Na janela do MEIDA deve estar 'Nova versao " + $novo.Versao + " pronta a instalar'."
  Write-Output "  Clica 'Reiniciar e atualizar' e depois carrega Enter aqui."
  [void](Read-Host "  Enter")
}

$limite = (Get-Date).AddMinutes(5)
$versaoAgora = VersaoDe $exeApp
while ((Get-Date) -lt $limite -and -not (VersaoBate $versaoAgora $novo.Versao)) {
  Start-Sleep -Seconds 2
  $versaoAgora = VersaoDe $exeApp
}
if (-not (VersaoBate $versaoAgora $novo.Versao)) {
  Morre ("o MEIDA.exe instalado reporta '" + $versaoAgora + "' depois da atualizacao.`n" +
    "     E' o defeito que este teste existe para apanhar: o latest.yml estava certo e a instalar falhou.")
}
Ok ("o MEIDA.exe instalado reporta " + $versaoAgora)

# ---------------------------------------------------------------------------
# 5. A build nova arranca ("abre")
# ---------------------------------------------------------------------------
Secao "5. A v$($novo.Versao) arranca"
if (-not (Get-Process -Name "MEIDA" -ErrorAction SilentlyContinue)) {
  Info "a app nao voltou sozinha: a abrir"
  Start-Process -FilePath $exeApp | Out-Null
}

# O backend escreve a porta em userData/porta.txt (pode nao ser a 5175 se estiver
# ocupada). O nome da pasta de perfil e' o da app, nao o do produto.
$portas = @(5175)
foreach ($u in @("streamapp", "MEIDA")) {
  $pt = Join-Path $env:APPDATA (Join-Path $u "porta.txt")
  if (Test-Path $pt) {
    $n = 0
    if ([int]::TryParse((Get-Content $pt -Raw).Trim(), [ref]$n)) { $portas = @($n) + $portas }
  }
}
$portas = @($portas | Select-Object -Unique)

$limite = (Get-Date).AddMinutes(3)
$saude = $null
while ((Get-Date) -lt $limite -and -not $saude) {
  foreach ($porta in $portas) {
    try {
      $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 ("http://127.0.0.1:" + $porta + "/api/health")
      if ($r.StatusCode -eq 200 -and $r.Content -match '"ok"\s*:\s*true') { $saude = $porta; break }
    } catch {
      # ainda a arrancar
    }
  }
  if (-not $saude) { Start-Sleep -Seconds 3 }
}
if ($saude) { Ok ("/api/health responde 200 na porta " + $saude) }
else { Falhou ("a app nao respondeu em /api/health (portas " + ($portas -join ", ") + ")") }

# ---------------------------------------------------------------------------
# Veredito
# ---------------------------------------------------------------------------
Secao "RESULTADO"
Info ("v" + $antigo.Versao + "  ->  " + $versaoAgora + "   (" + $app.Onde + ")")
Info ("instalador recebido e conferido: " + $recebido.Name)
if ($falhou -eq 0) {
  Remove-Item $Descargas -Recurse -Force -ErrorAction SilentlyContinue
  Info "descarregamentos apagados"
}
Write-Output ""
Write-Output ("  " + $ok + " ok, " + $falhou + " falha(s)")
exit $(if ($falhou) { 1 } else { 0 })
