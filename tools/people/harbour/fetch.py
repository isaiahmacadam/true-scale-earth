from pathlib import Path
import csv,json,hashlib,subprocess,shutil,concurrent.futures
pin=json.load(open('sources.json'))
tree=dict(sha=pin['revision'])
files={t['path'].split('/')[-1].lower():t for t in pin['files']}
def fetch(pair):
 f,t=pair
 if f.endswith('.fbx'):f=t['path'].split('/')[-1]
 def ok(path):
  return path.exists() and path.stat().st_size==t['size'] and hashlib.sha1(('blob '+str(t['size'])+'\0').encode()+path.read_bytes()).hexdigest()==t['sha']
 dest=Path(f)
 for d in ['.']:
  if ok(Path(d)/f):
   if d!='.': shutil.copyfile(Path(d)/f,dest)
   return
 subprocess.run(['curl','-fsSL','--max-time','65','--retry','3','https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/'+tree['sha']+'/'+t['path'],'-o',f])
 if not ok(dest):raise ValueError(f)
 print('ok',f,flush=True)
with concurrent.futures.ThreadPoolExecutor(7) as pool: list(pool.map(fetch,files.items()))
