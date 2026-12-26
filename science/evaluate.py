"""Generate evidence first. Migration, approximation and oracle agreement are independent."""
import json
import sys
import traceback
from pathlib import Path

from . import field, metrics, oracle, recount
from .archive import open_profile, read_pair
from .contract import CHECK_POINTS, checked, digest, emit, load_json, pack, require
from .numeric import environment_checks, parameter_checks


def migration(trial, profile, rows):
    root=trial/'evaluation'
    require(digest(root/'manifest.json')==profile['case']['evaluation'],'OLD','evaluation version')
    m=load_json(root/'manifest.json')
    require(m['points_sha256']==profile['Q_sha256'] and
            m['science_manifest_sha256']==profile['case']['trial'],'OLD','E links')
    old={}
    with checked(root,m['files']['results.jsonl']).open('rb') as f:
        for raw in f:
            row=json.loads(raw)
            if row['output_number']=='50' and row['condition_id']=='A0':
                require(row['point_id'] not in old,'OLD','duplicate point')
                old[row['point_id']]=row
    differences=[]
    for row in rows:
        ref=old.get(row['point_id'])
        record=dict(point_id=row['point_id'])
        if ref is None or any(ref[k]!=row[k] for k in ('xyz','layers','Q_sha256')):
            record.update(status='unavailable')
        else:
            for field_name in ('W','G'):
                record[field_name]=[x-y for x,y in zip(row[field_name],ref[field_name],strict=True)]
            record.update(status='compared',exact=(row==ref))
        differences.append(record)
    return differences


def run(series,trial,archive,out):
    p=open_profile(series,trial,archive)
    out.mkdir()
    a0=p['condition']
    q={'outputs':[p['Q']]}
    parameters=oracle.parameters()
    env=environment_checks()
    checks=[parameter_checks(c) for c in ([a0],parameters)]
    emit(out/'inputs.json',dict(schema='aso-eval-v1',representation=digest(archive/'representation.json'),
         case=p['caseRef'],profile=p['schema'],Q=p['Q_sha256'],scales=p['scales'],oraclePoints=CHECK_POINTS,
         output='50',population='all S rows',A0=a0,policy=p['policy'],environment=env,parameters=checks,
         code={f.name:digest(f) for f in Path(__file__).parent.glob('*.py')}))
    stats,raw,saved=read_pair(series,trial,archive,p,1,True)
    require(pack(stats)+b'\n'==(archive/'readback50.json').read_bytes(),'INPUT','source readback')
    arrays=field.prepare(saved,raw,[a0],p['records'][1]['bbox'])
    rows=[]
    with (out/'results.jsonl').open('xb') as stream:
        for point in p['Q']['points']:
            pid=point['point_id']
            print('A0 point',pid,flush=True)
            result,=field.evaluate_point(arrays,point['xyz'])
            row=dict(output_number='50',point_id=pid,xyz=point['xyz'],layers=point['layers'],
                     Q_sha256=p['Q_sha256'],**result,**metrics.row_metrics(result['W'],result['G'],p['scales']))
            stream.write(pack(row)+b'\n')
            stream.flush()
            rows.append(row)
    emit(out/'summary.json',metrics.summarize(rows,q,p['scales']))
    emit(out/'state.json',dict(status='COMPLETE_UNVERIFIED',completed_rows=len(rows)))
    emit(out/'manifest.json',dict(schema='aso-field-v1',representation=digest(archive/'representation.json'),
         files={f.name:digest(f) for f in out.iterdir()}))
    del arrays
    # Reopen before judging. A mismatch to the old producer does not suppress the oracle.
    rows=[json.loads(line) for line in (out/'results.jsonl').read_bytes().splitlines()]
    problems={}
    for stage in ('migration','recount','independent'):
        try:
            if stage=='migration':
                answer=migration(trial,p,rows)
            if stage=='recount':
                _,answer=recount.validate_evaluation(out,dict(result_rows=134,conditions=[a0],fixture=False,
                    records=p['records'],points_sha256=p['Q_sha256'],scales=p['scales']),q)
            if stage=='independent':
                answer=[]
                for pid in CHECK_POINTS:
                    print('oracle point',pid,flush=True)
                    r=rows[pid]
                    require(r['point_id']==pid and r['xyz']==p['Q']['points'][pid]['xyz'],'ORACLE','point')
                    check=oracle.check_point(raw,saved,r['xyz'],parameters[0],a0,r)
                    emit(out/f'oracle-{pid}.json',dict(point_id=pid,**check))
                    answer.append(dict(point_id=pid,status=check['status'],count=len(check['comparisons'])))
            emit(out/(stage+'.json'),answer)
        except Exception as exc:
            traceback.print_exc()
            problems[stage]=repr(exc)
    emit(out/'review.json',dict(evaluation=digest(out/'manifest.json'),errors=problems))
    require(not problems,'REVIEW','incomplete',failures=problems)


if __name__=='__main__':
    run(*map(Path,sys.argv[1:]))
