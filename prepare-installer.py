"""Run on Windows with the existing BLINOVA build environment."""
import os, sys, shutil, subprocess
from pathlib import Path
root=Path(__file__).resolve().parent
stage=root/'electron'/'installer-payload'
def run(args,cwd=root): subprocess.run([str(x) for x in args],cwd=cwd,check=True)
def copy(src,dst): shutil.copytree(src,dst,dirs_exist_ok=True)
def main():
    if os.name!='nt' or sys.maxsize<2**32: raise SystemExit('Use 64-bit Windows Python.')
    node=Path(shutil.which('node.exe') or 'C:/Program Files/nodejs/node.exe')
    mosq=Path(os.environ.get('BLINOVA_MOSQUITTO',str(Path(os.environ['ProgramFiles'])/'mosquitto/mosquitto.exe'))).resolve()
    base=Path(sys.base_prefix)
    for f in [node,mosq,mosq.with_name('mosquitto_passwd.exe'),base/'python.exe',root/'frontend/package.json']:
        if not f.is_file(): raise SystemExit(f'Missing: {f}')
    run(['cmd.exe','/d','/c','npm run build'],root/'frontend')
    if stage.exists(): shutil.rmtree(stage)
    stage.mkdir()
    py=stage/'python'; py.mkdir()
    for f in base.iterdir():
        if f.is_file() and (f.suffix.lower() in {'.dll','.exe'} or f.name.lower().startswith('license')): shutil.copy2(f,py/f.name)
    copy(base/'DLLs',py/'DLLs')
    shutil.copytree(base/'Lib',py/'Lib',ignore=shutil.ignore_patterns('site-packages','__pycache__','test','tests'))
    run([sys.executable,'-m','pip','install','--only-binary=:all:','--target',py/'Lib/site-packages','-r',root/'requirements-runtime.txt'])
    (stage/'node').mkdir(); shutil.copy2(node,stage/'node/node.exe')
    for f in node.parent.glob('LICENSE*'): shutil.copy2(f,stage/'node'/f.name)
    (stage/'mosquitto').mkdir()
    for f in mosq.parent.iterdir():
        if f.is_file() and (f.suffix.lower() in {'.dll','.exe'} or f.name.lower().startswith(('license','notice','epl','edl','copying'))): shutil.copy2(f,stage/'mosquitto'/f.name)
    (stage/'backend').mkdir()
    for name in ['main','auth','config','desktop_runner','check_connection','database','mqtt_service','broker_service','system_state','risk_engine','provision','device_setup']:
        shutil.copy2(root/'backend'/f'{name}.py',stage/'backend'/f'{name}.py')
    shutil.copy2(root/'broker/mosquitto.conf',stage/'mosquitto.conf')
    front=root/'frontend'; copy(front/'.next/standalone',stage/'frontend'); copy(front/'.next/static',stage/'frontend/.next/static'); copy(front/'public',stage/'frontend/public')
    if not (stage/'frontend/server.js').is_file(): raise RuntimeError('Standalone server missing')
    for f in list(stage.rglob('.env*')):
        if f.is_file(): f.unlink()
    run([py/'python.exe','-c','import fastapi,uvicorn,paho.mqtt.client,cryptography,websockets,sqlite3,serial; print("Bundled Python OK")'])
    run([stage/'node/node.exe','--version']); run([stage/'mosquitto/mosquitto.exe','-h'])
    print('Payload ready. Run npm run build:installer in electron.')
if __name__=='__main__': main()
