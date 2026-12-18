"""Independent SPL4 and NumPy reference. Adapted from Implement13/src/oracle.py.
The reference uses binary64, with input scale rounding and f32 projected ordering.
"""
import numpy as np

def cov(b):
 l,r=[q/np.maximum(np.linalg.norm(q,axis=1)[:,None],1e-6) for q in (b[:,4:8],b[:,8:12])]
 a,u,c,d=l.T;p,q,y,s=r.T
 L=np.array([[a,-u,c,-d],[u,a,-d,-c],[-c,d,a,-u],[d,c,u,a]]).transpose(2,0,1)
 R=np.array([[p,-q,y,s],[q,p,-s,y],[-y,s,p,q],[-s,-y,-q,p]]).transpose(2,0,1)
 M=np.maximum(b[:,12:16,None],1.e-6)*(R@L)
 S=M.transpose(0,2,1)@M
 v=np.maximum(S[:,3,3],1e-8);c=S[:,:3,3]
 return c,v,S[:,:3,:3]-c[:,:,None]*c[:,None,:]/v[:,None,None]
def evaluate(bank,constants,b,valid,width,height,cap):
 c,v,C=constants
 f=np.array(b['camera']['projectionValues'])
 dt=b['time']['effective']-bank[:,19];g=np.exp(-.5*dt**2/v)
 ix=np.flatnonzero((g>.05)&valid)
 pos=bank[ix,:3]+c[ix]*(dt[ix]/v[ix])[:,None]
 view=f[12:24].reshape(3,4);u=view[:,:3]
 xyz=pos@u.T+view[:,3];x,y,z=xyz.T
 fx,fy,cx,cy=f[8:12]
 px=(f[6]*fx*x/np.maximum(z,1e-8)+cx)*f[4]
 py=(fy*y/np.maximum(z,1e-8)+cy)*f[5]
 op=g[ix]/(1+np.exp(-bank[ix,3]))
 m=(z>1e-6)&(px>=0)&(py>=0)&(px<width)&(py<height)&(op>0)
 ix,x,y,z,px,py,op=[arr[m] for arr in (ix,x,y,z,px,py,op)]
 def jac(a,axis,fx,w):
  h=1.3*w/(2*fx)
  return (fx/z)[:,None]*(u[axis]-np.clip(a/z,-h,h)[:,None]*u[2])
 J=np.stack([jac(x,0,fx,width),jac(y,1,fy,height)],axis=1)
 Q=(J@C[ix])@J.transpose(0,2,1)+.3*np.eye(2)
 A,B,D=Q[:,0,0],Q[:,0,1],Q[:,1,1];det=A*D-B*B;mid=(A+D)/2
 radius=np.ceil(3*np.sqrt(np.maximum(1e-6,mid+np.sqrt(np.maximum(.1,mid**2-det)))))
 inv=np.array([D,-B,A]).T/det[:,None]
 bad=~((det>1.e-8)&(A>0)&(D>0)&(radius>0))
 if bad.any():
  sel=ix[bad];mean=bank[sel,21];st=np.maximum(1e-6,bank[sel,15])
  base=np.clip(mean*900+2+2*np.minimum(1,np.abs(dt[sel]/st)),3,14)
  r=np.maximum(1,base[:,None]*np.clip(bank[sel,12:14]/mean[:,None],.35,2.75))
  radius[bad]=np.maximum(base,r.max(1));inv[bad]=np.column_stack((1/np.maximum(.5,r[:,0]/3)**2,np.zeros(len(sel)),1/np.maximum(.5,r[:,1]/3)**2))
 a,b0,c0,d=[np.clip(np.trunc(x/16),0,n).astype(int) for x,n in [(px-radius,(width+15)//16),(py-radius,(height+15)//16),(px+radius+15,(width+15)//16),(py+radius+15,(height+15)//16)]]
 ok=(c0>a)&(d>b0)
 rect=a+(b0<<6)+(c0<<11)+(d<<17)
 values=np.column_stack((px,py,radius,z,inv,op,np.maximum(0,.5+.28209479177387814*bank[ix,16:19]),rect))[ok].astype('<f4')
 vix=ix[ok]; ids=vix[:cap];rank=ids[np.argsort(values[:len(ids),3],kind='stable')]
 return dict(temporal=int((g>.05).sum()),V=len(vix),A=len(ids),L=int(((c0-a)*(d-b0))[ok][:cap].sum()),degenerate=int(bad.sum())),vix,rank,values

def read_rows(path, rows):
    data = np.memmap(path, mode='r', dtype='u1')
    meta = data[:128].view('<u4')
    if list(meta[:2]) != [0x344c5053,2] or meta[3] or meta[4] or rows > meta[2]:
        raise ValueError('SPL4 profile or range')
    if meta[6:15].tolist()[:5] != [3,4,4,3,3] or list(meta[12:15]) != [1,1,1]:
        raise ValueError('attribute layout')
    cols = int(meta[11])+20
    values = np.ndarray((rows,cols), '<f4', buffer=data, offset=128)[::8]
    bank = np.zeros((len(values),24))
    bank[:,:3] = values[:,:3]
    bank[:,3] = values[:,-3]
    bank[:,4:12] = values[:,3:11]
    scale = values[:,[11,12,13,cols-1]].astype(float)
    bank[:,12:16] = np.exp(scale).astype('<f4') if data[21] else scale
    bank[:,16:19] = values[:,14:17]
    bank[:,19] = values[:,-2]
    bank[:,20] = np.arange(0,rows,8)
    bank[:,21] = np.maximum(1e-6,bank[:,12:15].mean(1)).astype('<f4')
    valid = (np.isfinite(bank).all(1) & (bank[:,12:16]>0).all(1) &
             (np.linalg.norm(bank[:,4:8],axis=1)>0) & (np.linalg.norm(bank[:,8:12],axis=1)>0))
    limit = np.finfo('f4').max
    valid &= ((bank[:,4:8]**2).sum(1)<=limit)&((bank[:,8:12]**2).sum(1)<=limit)&((bank[:,12:16]**2)<=limit).all(1)
    bank[~valid,:20] = 0
    return bank, valid, cov(bank)


def coefficients(data, path):
    bank, valid, (c,v,C) = data
    actual = np.fromfile(path,'<f4').reshape(-1,24)[:len(valid)]
    full = np.column_stack([bank[:,:3],1/(1+np.exp(-bank[:,3])),c,v,
        C[:,0,0],C[:,1,1],C[:,2,2],bank[:,21],C[:,0,1],C[:,0,2],C[:,1,2],bank[:,19],
        bank[:,16:19],np.maximum(1.e-6,bank[:,15]),np.maximum(1.e-6,bank[:,12:14])])
    return dict(rows=len(actual),rowIdentity=np.array_equal(actual.view('<u4')[:,22],bank[:,20]),
                validity=np.array_equal(actual.view('<u4')[:,23],valid),
                maxAbsPerWord=np.abs(actual[valid,:22]-full[valid]).max(0,initial=0).tolist())


def reference(data, state):
    bank,valid,constants = data
    r=state['render']
    w,h,step=r['width'],r['height'],r['stride']//8
    p=state['pose']
    lens=p['lens']
    f=np.array([1,w,h,0,1,1,1,0,lens['fx']*w/1280,lens['fy']*h/720,
                lens['cx']*w/1280-.5,lens['cy']*h/720-.5,*np.ravel(p['view']),*np.eye(4).ravel()],'<f4')
    b={'camera':{'projectionValues':f.astype(float)},'time':{'effective':float(np.float32(state['selected']))}}
    stats,ids,order,values=evaluate(bank[::step],tuple(x[::step] for x in constants),b,valid[::step],w,h,r['maxVisible'])
    stats['projectionFromPose']=np.array_equal(f,state['projection'])
    stats['K']=len(bank[::step])
    table=np.zeros((stats['K'],12),'<f4')
    table[ids]=values
    table.view('<u4')[ids,11]=values[:,11].astype('<u4')
    return stats,ids,order,table
