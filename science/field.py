# Adapted from the frozen SPH Step 3 aso_science_field.py for the A0 profile.
"""Direct four-field producer, all P rows and all Gaussian exponentials."""
from array import array
from fractions import Fraction
import math
from .contract import finite, require, xyz
from .numeric import exponent_check

class Sum:
    """Neumaier addition; each subset has its own compensation."""
    __slots__ = ('s','c')
    def __init__(self): self.s = self.c = 0.
    def add(self,v):
        t = self.s+v
        self.c += (self.s-t)+v if abs(self.s)>=abs(v) else (v-t)+self.s
        self.s = t
    def value(self): return self.s+self.c


def prepare(scientific,raw,params,bbox):
    require(len(scientific)==len(raw) and len(raw)%7==0,'SEMANTIC_MISMATCH','field arrays')
    amps=[];amplitude_zero=[];maxb=[0.]*4
    for j in range(4):maxb[j]=max(abs(scientific[k+3+j]) for k in range(0,len(raw),7))
    for c in params:
        values=array('d');zero=[0]*4
        for k in range(0,len(raw),7):
            for j in range(4):
                b=scientific[k+3+j];a=finite(b*c['normalizer'],'amplitude',source_row=k//7)
                zero[j]+=bool(b!=0 and a==0);values.append(a)
        amps.append(values);amplitude_zero.append(zero)
    return dict(scientific=scientific,raw=raw,params=params,bbox=bbox,amplitudes=amps,
                amplitude_underflows=amplitude_zero,max_abs_b=maxb)

def evaluate_point(prepared,point,*,block=8192):
    require(type(block) is int and 1<=block<=8192,'REQUEST_ERROR','block outside 1..8192')
    qx,qy,qz=xyz(point);data=prepared['scientific'];raw=prepared['raw'];params=prepared['params'];n=len(data)//7
    state=[]
    for c in params:
        state.append(dict(w=[Sum() for _ in range(4)],g=[Sum() for _ in range(4)],
            aw=[Sum() for _ in range(4)],ag=[Sum() for _ in range(4)],support=0,pressure_sources=0,velocity_sources=0,
            octants=[0]*8,exp_zero=0,exp_subnormal=0,term_underflows=[0]*4,w_term_underflows=[0]*4))
    nearest=math.inf;coincident=0
    constants=[(c['V'],c['h'],min(2*c['h'],2*c['re'])**2,2*c['variance'],1/(math.pi*c['h']**3)) for c in params]
    selected=sorted({0,n//2,n-1})
    for i in selected:
        pos=data[7*i:7*i+3];ds=[point[a]-pos[a] for a in range(3)]
        r2=(ds[0]*ds[0]+ds[1]*ds[1])+ds[2]*ds[2]
        for c in params:
            exponent_check(point,pos,Fraction(3,10)*Fraction(str(c['h']))**2,-r2/(2*c['variance']))
    minimum_normal=2.**-1022
    # No distance cutoff for Gaussian, including zero-attribute source rows.
    for start in range(0,n,block):
        for i in range(start,min(n,start+block)):
            k=7*i;dx=qx-raw[k];dy=qy-raw[k+1];dz=qz-raw[k+2]
            # The closed reader verified identical XYZ bits before sharing distance.
            r2=(dx*dx+dy*dy)+dz*dz
            if not math.isfinite(r2):finite(r2,'distance',source_row=i)
            nearest=min(nearest,r2);coincident+=r2==0
            for j,(volume,h,cut,twovar,wnorm) in enumerate(constants):
                s=state[j]
                if r2<cut:
                    z=math.sqrt(r2)/h
                    shape=1-1.5*z*z+.75*z*z*z if z<=1 else .25*(2-z)**3
                    require(0<=shape<=2,'UNSUPPORTED_NUMERICS','producer shape',source_row=i)
                    weight=shape*wnorm
                    s['support']+=1;s['pressure_sources']+=raw[k+3]!=0;s['velocity_sources']+=any(raw[k+a]!=0 for a in (4,5,6))
                    if dx!=0 and dy!=0 and dz!=0:s['octants'][4*int(dx>0)+2*int(dy>0)+int(dz>0)]+=1
                    for a in range(4):
                        v=(volume*raw[k+3+a])*weight
                        if v==0 and raw[k+3+a]!=0 and shape!=0:s['w_term_underflows'][a]+=1
                        if v:
                            s['w'][a].add(v);s['aw'][a].add(abs(v))
                            finite(s['w'][a].s,'W sum',source_row=i);finite(s['w'][a].c,'W compensation',source_row=i)
                exponent=-r2/twovar
                if not math.isfinite(exponent):finite(exponent,'exponent',source_row=i)
                e=math.exp(exponent)
                if not (math.isfinite(e) and 0<=e<=2):finite(float('nan'),'exp',source_row=i)
                if e==0:s['exp_zero']+=1
                else:
                    s['exp_subnormal']+=e<minimum_normal
                    amps=prepared['amplitudes'][j];offset=4*i
                    for a in range(4):
                        amplitude=amps[offset+a];v=amplitude*e
                        if not math.isfinite(v):finite(v,'G product',source_row=i)
                        if v:
                            s['g'][a].add(v);s['ag'][a].add(abs(v))
                            finite(s['g'][a].s,'G sum',source_row=i);finite(s['g'][a].c,'G compensation',source_row=i)
                        elif amplitude!=0:s['term_underflows'][a]+=1
    answer=[]
    for j,(s,c) in enumerate(zip(state,params)):
        w=[finite(x.value(),'W final') for x in s['w']];g=[finite(x.value(),'G final') for x in s['g']]
        answer.append(dict(condition_id=c['condition_id'],W=w,G=g,
            sum_abs_W=[finite(x.value(),'W absolute sum') for x in s['aw']],
            sum_abs_G=[finite(x.value(),'G absolute sum') for x in s['ag']],
            diagnostics=dict(support=s['support'],pressure_sources=s['pressure_sources'],velocity_sources=s['velocity_sources'],
                octants=s['octants'],sparse_support=s['support']<8 or not all(s['octants']),
                nearest_distance=math.sqrt(nearest),coincident_source_rows=coincident,
                bbox_outside=any(point[a]<prepared['bbox'][0][a] or point[a]>prepared['bbox'][1][a] for a in range(3)),
                exp_zero=s['exp_zero'],exp_subnormal=s['exp_subnormal'],
                amplitude_underflows=prepared['amplitude_underflows'][j],term_underflows=s['term_underflows'],
                w_term_underflows=s['w_term_underflows'],contributor_count=n,selected_exponent_rows=selected)))
    return answer
