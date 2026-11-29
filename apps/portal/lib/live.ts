export function watchLive(load: () => void): () => void {
  const tick = () => {
    if (document.hidden) return;
    if (document.documentElement.dataset.sse === "open") return;
    load();
  };
  const onLive = () => {
    if (!document.hidden) load();
  };
  const poll = window.setInterval(tick, 4000);
  window.addEventListener("gcho-live", onLive);
  document.addEventListener("visibilitychange", onLive);
  return () => {
    window.clearInterval(poll);
    window.removeEventListener("gcho-live", onLive);
    document.removeEventListener("visibilitychange", onLive);
  };
}
