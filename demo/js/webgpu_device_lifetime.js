// One loss promise handler per device. Completed frames unsubscribe instead of
// retaining their raw arrays, resources and closures for the device lifetime.
const devices=new WeakMap();
export function deviceLifetime(device) {
  let state=devices.get(device);
  if(state)return state;
  const listeners=new Set();
  state={lost:false,queueUnknown:false,
    subscribe(fn){if(state.lost){fn();return ()=>{};}listeners.add(fn);return ()=>listeners.delete(fn);},
    pendingSubscribers:()=>listeners.size};
  devices.set(device,state);
  device.lost?.then(()=>{
    state.lost=true;
    const pending=[...listeners];listeners.clear();
    for(const fn of pending)fn();
  });
  return state;
}
