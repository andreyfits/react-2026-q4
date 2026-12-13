import { useState } from 'react';

/**
 * Demonstrates the Error Boundary: clicking arms the button, and the error is thrown
 * during the subsequent render — errors in event handlers do NOT propagate to boundaries,
 * so the throw has to happen in render for the boundary to catch it.
 */
export function ThrowButton() {
  const [shouldThrow, setShouldThrow] = useState(false);

  if (shouldThrow) {
    throw new Error('Test error triggered by the Throw button');
  }

  return (
    <button type="button" className="button button--ghost" onClick={() => setShouldThrow(true)}>
      Throw test error
    </button>
  );
}
