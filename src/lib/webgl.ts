/** Kept apart from three.js so pages can test for WebGL without downloading it. */
export const canWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
