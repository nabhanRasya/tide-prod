// Sumber sentuhan bersama supaya mata Binar bisa mengikuti jari di mana pun di layar.
const listeners = new Set();

export function onGaze(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Dipasang di View akar. Handler sentuh ini hanya mengamati, tidak merebut gestur.
export function lookAt(event) {
  const { pageX, pageY } = event.nativeEvent;
  listeners.forEach((fn) => fn(pageX, pageY));
}
