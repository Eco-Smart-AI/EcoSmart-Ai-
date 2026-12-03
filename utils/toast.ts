type Listener = (message: string) => void;
let listener: Listener | null = null;

/** Show a short message at the bottom of the screen (replaces browser alert()). */
export function showToast(message: string) {
  if (listener) listener(message);
}

export function setToastListener(l: Listener | null) {
  listener = l;
}
