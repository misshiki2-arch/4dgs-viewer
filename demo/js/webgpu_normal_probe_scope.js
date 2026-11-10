// Internal capability for the finite normal-output diagnostic. No GPU handles
// or callbacks are accepted by its public runner. The capability binds all
// fixed fault points to the newly created probe canvas/device only.
const scopes=new WeakMap();
let sequence=0;
export function issueNormalProbeScope({device,canvas,caseName,requestIdentity}) {
  if(!['seed','N','O','Z','C','E','L'].includes(caseName)||!device||!canvas||!requestIdentity)
    throw Error('normal-probe:scope');
  const token=Object.freeze({});
  scopes.set(token,{device,canvas,caseName,requestIdentity,stage:'created',terminal:null,
    candidateLabel:`normal-probe-candidate-${++sequence}`,adoption:{requestIdentity,adopted:false}});return token;
}
export function requireNormalProbeScope(token,device,canvas,requestIdentity) {
  const s=scopes.get(token);
  if(!s||s.device!==device||s.canvas!==canvas||s.requestIdentity!==requestIdentity)throw Error('normal-probe:owner');
  return s;
}
