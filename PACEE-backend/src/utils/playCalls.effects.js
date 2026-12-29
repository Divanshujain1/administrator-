export const runPlayCallSideEffectSafely = async (effect, onFailure = () => {}) => {
  try {
    await effect();
    return true;
  } catch {
    try {
      onFailure();
    } catch {
      // A reporting failure must not replace the committed action result.
    }
    return false;
  }
};
