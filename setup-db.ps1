$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$envFile = Join-Path $root '.env.local'
$match = Select-String -Path $envFile -Pattern '^DATABASE_URL=postgres://wasel:([^@]+)@' | Select-Object -First 1
if (-not $match) { throw "DATABASE_URL not found in $envFile" }
$waselPw = $match.Matches[0].Groups[1].Value

$psql = 'C:\Program Files\PostgreSQL\19\bin\psql.exe'
if (-not (Test-Path $psql)) { throw "psql not found at $psql" }

$env:PGPASSWORD = Read-Host 'Enter the postgres superuser password'
& $psql -U postgres -h 127.0.0.1 -v ON_ERROR_STOP=1 -Atc 'SELECT 1' | Out-Null

$roleExists = (& $psql -U postgres -h 127.0.0.1 -Atc "SELECT 1 FROM pg_roles WHERE rolname='wasel'")
if ($roleExists -eq '1') {
  & $psql -U postgres -h 127.0.0.1 -v ON_ERROR_STOP=1 -c "ALTER ROLE wasel WITH LOGIN PASSWORD '$waselPw'"
} else {
  & $psql -U postgres -h 127.0.0.1 -v ON_ERROR_STOP=1 -c "CREATE ROLE wasel LOGIN PASSWORD '$waselPw'"
}

$dbExists = (& $psql -U postgres -h 127.0.0.1 -Atc "SELECT 1 FROM pg_database WHERE datname='wasel'")
if ($dbExists -ne '1') {
  & $psql -U postgres -h 127.0.0.1 -v ON_ERROR_STOP=1 -c 'CREATE DATABASE wasel OWNER wasel'
}
Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
Write-Output 'wasel role and database ready.'
