@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
set "FX_TAG="
for /f "delims=" %%T in ('node -e "const s=require('./docs/project-state.json');const c=[...s.localPreviewHistory,s.candidate].reverse().find(x=>x?.preview&&x.source==='docs/releases/FX-237-'+x.tag+'-source.json');if(c&&/^b[1-9][0-9]*$/.test(c.tag)) console.log(c.tag)"') do set "FX_TAG=%%T"
if not defined FX_TAG (
  echo Missing local FX-237 preview.
  pause
  exit /b 1
)
node tools\start-duke234.cjs 19935 %FX_TAG% --open --managed-host
if errorlevel 1 pause
