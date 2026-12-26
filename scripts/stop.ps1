$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
npm.cmd run stop
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
