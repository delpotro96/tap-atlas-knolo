"""Build/verify an offline evidence bundle using the three official local CLIs.
No remote mounts, credentials, uploads, package installs, or model calls."""
from pathlib import Path
import argparse, hashlib, json, os, shutil, subprocess, sys, tempfile
ROOT=Path(__file__).resolve().parents[1]
NODE=shutil.which("node")
def tool(package, binary):
    return [NODE, str(ROOT/"node_modules"/"@knolo"/package/"bin"/binary)]
CLI=tool("cli","knolo.mjs"); BOX=tool("box","knolo-box.mjs"); MCP=tool("mcp","knolo-mcp.mjs")
QUERIES={"coordinates":("CSS client coordinate grid logical tile", "Coordinate grid"),"bars":("empty gutter letterbox pillarbox missed tap", "Empty gutter"),"epoch":("frame epoch stale geometry after resize", "Frame epoch")}
def read(p):return json.loads(Path(p).read_text())
def write(p,d):Path(p).write_text(json.dumps(d,indent=2,ensure_ascii=True)+"\n")
def cmd(args,env,cwd,ok=True):
    r=subprocess.run([str(a) for a in args],cwd=cwd,env=env,capture_output=True,text=True,timeout=40)
    if ok and r.returncode:raise RuntimeError(f'{args[1:3]} failed ({r.returncode}): {r.stderr[-1200:]} {r.stdout[-350:]}')
    return r
def env_for(home):
    # Isolate user profiles, checkout, Knolo environment, credentials and system-specific configuration.
    return {"HOME":str(home),"USERPROFILE":str(home),"PATH":os.environ.get("PATH",""),"LANG":"C.UTF-8","TZ":"UTC","SYSTEMROOT":os.environ.get("SYSTEMROOT","")}
def replay(e):
    pins=read(e/'pins.json'); image=e/'atlas.v5'
    assert hashlib.sha256(image.read_bytes()).hexdigest()==pins['byteSha256']
    with tempfile.TemporaryDirectory() as scratch:
        env=env_for(scratch)
        for k in QUERIES:
            b=e/(k+'.receipt.json')
            verified=json.loads(cmd(CLI+['receipt','verify',b,'--pack',image],env,scratch).stdout)
            cited=json.loads(cmd(CLI+['receipt','cite',b,'--pack',image],env,scratch).stdout)
            assert verified['ok'] and verified['redactedCaller'] and verified['decision']=='allow' and verified['integrity']=='record-and-replay'
            assert cited==read(e/(k+'.cite.json')) and cited['pack']['stateRoot']==pins['stateRoot']
        # Negative controls: different bundle pin and single changed image byte must both fail checking.
        bad=read(e/'bars.receipt.json');bad['pack']['byteSha256']='0'*64
        path=Path(scratch)/'negative.json';write(path,bad)
        assert cmd(CLI+['receipt','verify',path,'--pack',image],env,scratch,False).returncode != 0
        bytes_=bytearray(image.read_bytes());bytes_[-1]^=1
        bad_image=Path(scratch)/'negative.v5';bad_image.write_bytes(bytes_)
        assert cmd(CLI+['receipt','verify',e/'bars.receipt.json','--pack',bad_image],env,scratch,False).returncode != 0
    print('Replay: 3/3 portable receipts verified and cited; 2/2 mismatched controls rejected.',flush=True)
def build(e):
    # Refuse to overwrite a prior evidence production.
    e.mkdir(parents=True,exist_ok=True)
    if any(e.iterdir()): raise SystemExit('Build destination must be empty: '+str(e))
    with tempfile.TemporaryDirectory(prefix='tap-atlas-') as root_:
        root=Path(root_); home=root/'publisher';receiver=root/'receiver';home.mkdir();receiver.mkdir()
        shutil.copytree(ROOT/'pack',home/'skills'); (home/'managed').mkdir()
        env=env_for(home); cfg=home/'box.json'
        cmd(BOX+['init','--config',cfg,'--skills',home/'skills','--managed-skills',home/'managed','--agent','atlas-builder'],env,home)
        cmd(BOX+['build','--config',cfg],env,home)
        report=json.loads(cmd(BOX+['export','--config',cfg,'--out',home/'export','--license','Apache-2.0'],env,home).stdout)
        assert report['ok'] and [i['scope'] for i in report['images']]==['skills']
        pins=read(home/'.knolo/box/pins.json')['scopes'];assert list(pins)==['skills']
        image=e/'atlas.v5';shutil.copyfile(home/'export/skills.v5',image)
        write(e/'pins.json',{'byteSha256':pins['skills']['sha256'],'stateRoot':pins['skills']['stateRoot']})
        policy=receiver/'policy.json';shutil.copyfile(home/'.knolo/box/policy.json',policy)
        env=env_for(receiver); cfgR=receiver/'mount.json';audit=receiver/'audit';audit.mkdir()
        cmd(CLI+['verify',image],env,receiver)
        cmd(CLI+['mount','add','sha256:'+pins['skills']['sha256'],'--path',image,'--policy',policy,'--config',cfgR,'--id','skills','--agent','atlas-reader','--audit-dir',audit],env,receiver)
        messages=[{'id':1,'method':'initialize','params':{'protocolVersion':'2025-11-25','capabilities':{},'clientInfo':{'name':'tap-atlas-proof','version':'1'}}},{'method':'notifications/initialized'}]
        for i,(query,_) in enumerate(QUERIES.values(),2):
            messages.append({'id':i,'method':'tools/call','params':{'name':'knolo_search','arguments':{'query':query,'imageIds':['skills'],'limit':1}}})
        # Keep stdin open until all search and follow-up pinned reads have returned.
        proc=subprocess.Popen([*MCP,'--config',str(cfgR)],cwd=receiver,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,bufsize=1)
        from threading import Thread
        from queue import Queue
        lines=Queue()
        def reader():
            for line in proc.stdout: lines.put(line)
            lines.put(None)
        Thread(target=reader,daemon=True).start()
        def send(m):
            proc.stdin.write(json.dumps({'jsonrpc':'2.0',**m})+'\n');proc.stdin.flush()
        def ask(m):
            send(m)
            while True:
                line=lines.get(timeout=20)
                if line is None:raise RuntimeError('MCP ended')
                obj=json.loads(line)
                if obj.get('id')==m['id']:
                    if 'error' in obj or obj['result'].get('isError'):raise RuntimeError(str(obj)[:1000])
                    return obj['result']
        try:
            assert ask(messages[0])['serverInfo']['name']=='knolo';send(messages[1])
            log={}
            for i,(key,(query,title)) in enumerate(QUERIES.items(),2):
                found=ask(messages[i])['structuredContent']
                hit=found['hits'][0]; assert title.lower() in hit['excerpt'].lower(),str(hit)[:1200]
                read_hit=ask({'id':i+20,'method':'tools/call','params':{'name':'knolo_get','arguments':{k:hit[k] for k in ('imageId','objectId','stateRoot')}}})['structuredContent']
                assert title.lower() in read_hit['content'].lower()
                rid=found['receipts'][0]['receiptId']; bundle=e/(key+'.receipt.json')
                cmd(CLI+['receipt','export',rid,'--config',cfgR,'--redact','--out',bundle],env,receiver)
                verified=json.loads(cmd(CLI+['receipt','verify',bundle,'--pack',image],env,receiver).stdout)
                cited=json.loads(cmd(CLI+['receipt','cite',bundle,'--pack',image],env,receiver).stdout)
                write(e/(key+'.verify.json'), verified);write(e/(key+'.cite.json'),cited)
                log[key]={'query':query,'matchedRule':title,'objectId':hit['objectId'],'receiptId':rid}
            assert ask({'id':40,'method':'tools/call','params':{'name':'knolo_verify','arguments':{'imageId':'skills'}}})['structuredContent']['results'][0]['valid']
            write(e/'searches.json',log)
        finally:
            proc.terminate()
            try:proc.wait(timeout=3)
            except subprocess.TimeoutExpired:proc.kill();proc.wait()
        print('Built three-rule image and captured three real local MCP searches and pinned reads.',flush=True)
    replay(e)
if __name__=='__main__':
    p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group();g.add_argument('--build',metavar='EMPTY_DIR');g.add_argument('--replay',metavar='EVIDENCE_DIR')
    a=p.parse_args()
    if a.build:build(Path(a.build).resolve())
    else:replay(Path(a.replay).resolve() if a.replay else ROOT/'evidence')
