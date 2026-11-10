// Frame-local retirement only. A rejected queue wait is not completion:
// retain these resources until this same device reports loss.
export async function releaseSubmittedFrameResources(device, resources) {
  let owned = [...new Set(resources.filter(Boolean))];
  const release = () => {
    const ready = owned;
    owned = [];
    for (const resource of ready) resource.destroy?.();
  };
  const lost = device.lost?.then(() => { release(); return true; });
  const completed = Promise.resolve().then(() => device.queue.onSubmittedWorkDone())
    .then(() => { release(); return true; }, () => false);
  // Do not hide the original error by waiting forever after a rejected wait.
  // The loss handler above still owns (and eventually retires) the resources.
  await (lost ? Promise.race([completed, lost]) : completed);
}
