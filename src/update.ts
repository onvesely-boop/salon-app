/**
 * New versions wait until the app is started again, so they never interrupt a booking.
 * This runs before anything is shown: if a new version is waiting, switch to it now.
 */
export async function startLatestVersion(): Promise<void> {
  if (!import.meta.env.PROD || import.meta.env.MODE === 'sample' || !('serviceWorker' in navigator)) return;
  const url = import.meta.env.BASE_URL;
  const current = await navigator.serviceWorker.getRegistration(url);
  const waiting = current?.waiting;
  if (waiting && navigator.serviceWorker.controller) {
    const switched = new Promise<boolean>((done) => {
      navigator.serviceWorker.addEventListener('controllerchange', () => done(true), { once: true });
      setTimeout(() => done(false), 3000);
    });
    waiting.postMessage({ type: 'SKIP_WAITING' });
    if (await switched) {
      location.reload();
      await new Promise(() => {}); // the page is going away
    }
  }
  navigator.serviceWorker.register(`${url}sw.js`, { scope: url }).catch(console.error);
}
