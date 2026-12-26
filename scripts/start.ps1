$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
npm.cmd run dev
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
