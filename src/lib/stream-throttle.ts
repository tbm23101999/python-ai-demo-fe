export function createStreamThrottler(onUpdate: (value: string) => void) {
  let latest = "";
  let frameId: number | null = null;

  return {
    push(value: string) {
      latest = value;

      if (frameId !== null) {
        return;
      }

      frameId = requestAnimationFrame(() => {
        onUpdate(latest);
        frameId = null;
      });
    },
    flush() {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }

      onUpdate(latest);
    },
  };
}
