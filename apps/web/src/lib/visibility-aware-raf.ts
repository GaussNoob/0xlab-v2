type AnimationRender = (timestamp: number) => void;

/**
 * Runs a visualizer loop only while its host is on screen and the document is visible.
 * The caller owns every Three.js resource; this helper only owns scheduling observers.
 */
export function createVisibilityAwareAnimationLoop(host: Element, render: AnimationRender): () => void {
  let frame = 0;
  let intersecting = true;
  let disposed = false;

  const canRender = () => !disposed && intersecting && !document.hidden;

  const schedule = () => {
    if (frame || !canRender()) return;
    frame = window.requestAnimationFrame(tick);
  };

  const tick = (timestamp: number) => {
    frame = 0;
    if (!canRender()) return;
    render(timestamp);
    schedule();
  };

  const refresh = () => {
    if (canRender()) {
      schedule();
      return;
    }
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
    intersecting = entry?.isIntersecting ?? true;
    refresh();
  }, { rootMargin: "120px", threshold: 0.01 });

  observer?.observe(host);
  document.addEventListener("visibilitychange", refresh);
  schedule();

  return () => {
    disposed = true;
    if (frame) window.cancelAnimationFrame(frame);
    observer?.disconnect();
    document.removeEventListener("visibilitychange", refresh);
  };
}
