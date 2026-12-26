$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
npm.cmd install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm.cmd run setup
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
