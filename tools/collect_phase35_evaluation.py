"""Exclusively copy named originals before checking their eligibility in a child process."""
import argparse
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

PYTHON = Path('/home/demo/miniconda3/envs/4dgs310/bin/python')
BUNDLE = Path('/home/demo/work/reports/webgpu-4dgs-viewer/phase35-prepare-validation1')


def identity(p):
    with p.open('rb') as f:
        h=hashlib.sha256()
        for b in iter(lambda:f.read(2**20),b''):h.update(b)
    return dict(size=p.stat().st_size,sha256=h.hexdigest())


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('work',choices=['phase35-first','phase35-q0','phase35-use','phase35-near','phase35-overlap'])
    parser.add_argument('run',type=int)
    parser.add_argument('output',type=Path)
    parser.add_argument('--source',type=Path,default=Path('/home/demo/work/json'))
    parser.add_argument('--session',type=Path)
    parser.add_argument('--cpu',action='store_true')
    a=parser.parse_args()
    if Path(sys.executable)!=PYTHON:parser.error('use the designated Python environment')
    source=a.source.resolve(strict=True);target=a.output.resolve()
    if a.cpu:
        if not source.is_relative_to(BUNDLE/'cpu') or not target.is_relative_to(BUNDLE/'cpu'):parser.error('isolated CPU paths required')
    elif source!=Path('/home/demo/work/json') or target.parent!=BUNDLE:
        parser.error('real collection source or destination')
    if source==target or target.is_relative_to(source):parser.error('separate paths required')
    target.mkdir(exist_ok=False);original=target/'original';original.mkdir()
    stem=f'{a.work}-run{a.run}-phase35-'
    copied={};status='incomplete-requires-review';code=2;reader_exit=None
    try:
        for item in sorted(source.glob(stem+'*')):
            if item.name.endswith(':Zone.Identifier'):continue
            if not item.is_file() or item.is_symlink():raise ValueError('unexpected source member '+item.name)
            dest=original/item.name
            before=identity(item)
            with item.open('rb') as src,dest.open('xb') as dst:shutil.copyfileobj(src,dst)
            copied[item.name]=identity(dest)
            if copied[item.name]!=before or identity(item)!=before:raise ValueError('copy mismatch '+item.name)
        command=[str(PYTHON),str(Path(__file__).with_name('read_phase35_evaluation.py').resolve()),str(BUNDLE),str(original),
                 a.work,str(a.run),str(target/'reader.json')]
        if a.cpu:command.append('--cpu')
        if a.session:
            declared=a.session.resolve()
            if declared.is_file():
                retained=target/'session.json'
                with declared.open('rb') as src,retained.open('xb') as dst:shutil.copyfileobj(src,dst)
                if identity(retained)!=identity(declared):raise ValueError('session copy mismatch')
                declared=retained
            command+=['--session',str(declared)]
        with (target/'reader.stdout').open('xb') as stdout,(target/'reader.stderr').open('xb') as stderr:
            child=subprocess.run(command,cwd=target,stdin=subprocess.DEVNULL,stdout=stdout,stderr=stderr)
        reader_exit=child.returncode;code=0 if child.returncode==0 else 2
        result=json.loads((target/'reader.json').read_bytes());status=result['status']
        details=dict(readerExit=reader_exit,argv=command,cwd=str(target),stdin='DEVNULL',stage=result.get('stage'),
                     request=result.get('request'),mismatch=result.get('mismatch'))
    except Exception as err:
        details=dict(readerExit=reader_exit,error=str(err))
    receipt=dict(status=status,accepted=False,performanceEligible=False,source=str(source),originalMembers=copied,
                 originalsMatch=all(identity(original/k)==v==identity(source/k) for k,v in copied.items()),**details)
    with (target/'receipt.json').open('x') as f:json.dump(receipt,f,indent=2);f.write('\n')
    print(json.dumps(receipt));return code


if __name__=='__main__':raise SystemExit(main())
