// Owner bar: after a CMS save, shows whether the live site has caught up with main.

// Owner bar: only asked for when the owner hint cookie is present
// (set by /admin/manage and /api/me), so visitors never trigger the request.
// The answer from /api/me decides; the cookie alone shows nothing.
// Deploy status after a CMS save: the live build's commit against the
// newest commit on main (/api/cms/deploy, owner only). Checks every
// 20 s while a build runs; says when it is live or seems stuck.
export function watchDeploy(bar: HTMLElement) {
  const status = bar.querySelector<HTMLElement>('[data-owner-deploy]')!;
  const reload = bar.querySelector<HTMLButtonElement>('[data-owner-reload]')!;
  reload.addEventListener('click', () => location.reload());
  let waited = false;
  const check = () =>
    fetch('/api/cms/deploy')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const latest = data?.latest;
        if (!latest || !data.live) return;
        if (latest.sha === data.live) {
          if (waited) {
            status.textContent = bar.dataset.deployDone!;
            reload.hidden = false;
          }
          return;
        }
        waited = true;
        const minutes = Math.max(
          0,
          Math.round((Date.now() - Date.parse(latest.date)) / 60_000),
        );
        const slow = minutes >= 15;
        status.textContent = (
          slow ? bar.dataset.deploySlow! : bar.dataset.deployBuilding!
        ).replace('{minutes}', String(minutes));
        status.title = latest.message;
        if (minutes < 60) setTimeout(check, 20_000);
      })
      .catch(() => {});
  check();
}
