# Gera o acesso a nuvem da Bambu Lab e grava no .env.local
# (BAMBU_TOKEN, BAMBU_UID, BAMBU_SERIAL). Nada e mostrado na tela.
# Uso: powershell -ExecutionPolicy Bypass -File scripts\bambu-token.ps1

$ErrorActionPreference = "Stop"
$api = "https://api.bambulab.com"
$envFile = Join-Path $PSScriptRoot "..\.env.local"

function Post-Json($url, $body) {
  Invoke-RestMethod -Method Post -Uri $url -ContentType "application/json" -Body ($body | ConvertTo-Json)
}

$email = Read-Host "E-mail da conta Bambu"
$senhaSegura = Read-Host "Senha da conta Bambu" -AsSecureString
$senha = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
  [Runtime.InteropServices.Marshal]::SecureStringToBSTR($senhaSegura))

$r = Post-Json "$api/v1/user-service/user/login" @{ account = $email; password = $senha; apiError = "" }
$senha = $null

if (-not $r.accessToken -and $r.loginType -eq "verifyCode") {
  Post-Json "$api/v1/user-service/user/sendemail/code" @{ email = $email; type = "codeLogin" } | Out-Null
  $codigo = Read-Host "A Bambu mandou um codigo para seu e-mail. Digite o codigo"
  $r = Post-Json "$api/v1/user-service/user/login" @{ account = $email; code = $codigo }
}

if (-not $r.accessToken -and $r.tfaKey) {
  $tfa = Read-Host "Codigo do autenticador (2FA)"
  $resp = Invoke-WebRequest -Method Post -Uri "https://bambulab.com/api/sign-in/tfa" -ContentType "application/json" `
    -Body (@{ tfaKey = $r.tfaKey; tfaCode = $tfa } | ConvertTo-Json) -UseBasicParsing
  $m = [regex]::Match(($resp.Headers["Set-Cookie"] -join ";"), "token=([^;]+)")
  if ($m.Success) { $r = @{ accessToken = $m.Groups[1].Value } }
}

if (-not $r.accessToken) { Write-Host "Nao consegui entrar. Resposta: $($r | ConvertTo-Json -Compress)"; exit 1 }
$token = $r.accessToken
$h = @{ Authorization = "Bearer $token" }

$pref = Invoke-RestMethod -Uri "$api/v1/design-user-service/my/preference" -Headers $h
$uid = $pref.uid

$bind = Invoke-RestMethod -Uri "$api/v1/iot-service/api/user/bind" -Headers $h
$devs = @($bind.devices)
if ($devs.Count -eq 0) { Write-Host "Nenhuma impressora vinculada a essa conta."; exit 1 }
$dev = $devs[0]
if ($devs.Count -gt 1) {
  for ($i = 0; $i -lt $devs.Count; $i++) { Write-Host "[$i] $($devs[$i].name) ($($devs[$i].dev_product_name))" }
  $dev = $devs[[int](Read-Host "Numero da impressora")]
}

$linhas = @()
if (Test-Path $envFile) {
  $linhas = [IO.File]::ReadAllLines($envFile) | Where-Object { $_ -notmatch "^BAMBU_(TOKEN|UID|SERIAL)=" }
}
$linhas += "BAMBU_TOKEN=$token"
$linhas += "BAMBU_UID=$uid"
$linhas += "BAMBU_SERIAL=$($dev.dev_id)"
[IO.File]::WriteAllText((Resolve-Path $envFile), (($linhas -join "`n") + "`n"), (New-Object Text.UTF8Encoding $false))

Write-Host "Pronto! Impressora '$($dev.name)' gravada no .env.local."
