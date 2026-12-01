import { deviceLifetime } from './webgpu_device_lifetime.js';
// A rejected wait never permits early destruction. Only same-device completion
// or loss retires submitted resources; unknown completion blocks later frames.
export async function releaseSubmittedFrameResources(device, resources) {
  let owned=[...new Set(resources.filter(Boolean))];
  if(!owned.length)return;
  const lifetime=deviceLifetime(device);
  const release=()=>{const ready=owned;owned=[];for(const resource of ready)resource.destroy?.();};
  if(lifetime.lost){release();return;}
  let unsubscribe;
  const lost=new Promise(resolve=>{unsubscribe=lifetime.subscribe(()=>{release();resolve(true);});});
  const completed=Promise.resolve().then(()=>device.queue.onSubmittedWorkDone()).then(()=>{
    release();unsubscribe();return true;
  },error=>{
    lifetime.queueUnknown=true;
    // Keep exactly this pending ownership until loss, not an entire frame.
    return false;
  });
  await Promise.race([completed,lost]);
}

// Call-local ownership, registered at creation (before mapped writes can fail).
// This is an allocator, not a substitute GPUDevice: provenance keeps the actual
// device. Submission defaults to all resources allocated so far; a consumer
// borrowing only selected resources can record those actual uses explicitly.
// later, unsubmitted allocations can still be retired immediately on failure.
export function createFrameResourceOwner(device) {
  const resources = new Map();
  const scopes = [];
  const own = resource => { resources.set(resource, false); return resource; };
  const owner = {
    adopt(items) { for (const resource of items.filter(Boolean)) own(resource); },
    createBuffer: descriptor => own(device.createBuffer(descriptor)),
    createTexture: descriptor => own(device.createTexture(descriptor)),
    openScopes() {
      for (const filter of ['out-of-memory', 'validation']) {
        device.pushErrorScope(filter); scopes.push(filter);
      }
    },
    submitted(items = resources.keys()) {
      for (const resource of items) {
        if (!resources.has(resource)) throw new Error('frame-resource-not-owned');
        resources.set(resource, true);
      }
    },
    submit(commands) { owner.submitted(); device.queue.submit(commands); },
    completed(items = resources.keys()) {
      for (const resource of items) {
        if (!resources.has(resource)) throw new Error('frame-resource-not-owned');
        resources.set(resource, false);
      }
    },
    detach(items = [...resources.keys()]) {
      for (const resource of items) resources.delete(resource);
    },
    async checkErrors(primary = null) {
      const gpuErrors = [], scopeFailures = [];
      while (scopes.length > 0) {
        const type = scopes.pop();
        try {
          const gpuError = await device.popErrorScope();
          // A scope's filter specifies the returned GPUError subtype. GPUError
          // guarantees message, not Error.name; never parse the message for type.
          if (gpuError) gpuErrors.push({type, message: String(gpuError.message).slice(0, 256)});
        } catch (error) {
          scopeFailures.push(error);
        }
      }
      // Pop order is not causal order. Report all observed types without choosing
      // one as the root cause. An already-known exception remains the same object.
      let failure = primary;
      if (!failure && gpuErrors.length) {
        failure = new Error(`frame-gpu-error:${gpuErrors.map(e => `${e.type}:${e.message}`).sort().join(';')}`);
        failure.gpuPrimaryCause = 'undetermined';
      }
      if (!failure) failure = scopeFailures.shift();
      if (failure && gpuErrors.length) {
        failure.gpuPrimaryCause ??= 'existing-exception';
        (failure.gpuErrors ??= []).push(...gpuErrors);
      }
      for (const error of scopeFailures) {
        if (failure !== error) (failure.cleanupErrors ??= []).push(String(error.message).slice(0, 256));
      }
      if (!primary && failure) throw failure;
    },
    async release(primary = null) {
      let failure = primary;
      try { await owner.checkErrors(primary); } catch (error) { failure = error; }
      const pending = [];
      for (const [resource, submitted] of resources) {
        resources.delete(resource);
        if (submitted) pending.push(resource);
        else {
          try { resource.destroy?.(); }
          catch (error) { if (!failure) failure = error; }
        }
      }
      // The existing queue/loss retirement keeps rejected waits from becoming
      // permission to destroy in-flight work. Transfer responsibility once.
      try { if (pending.length) await releaseSubmittedFrameResources(device, pending); }
      catch (error) { if (!failure) failure = error; }
      if (!primary && !failure && deviceLifetime(device).queueUnknown) failure=new Error('frame-queue-completion-unknown');
      if (!primary && failure) throw failure;
    }
  };
  return owner;
}
