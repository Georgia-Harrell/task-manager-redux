/*
  debouce.js:
  - Returns a debounced version of a function
  - Delays execution until calls stop for the specified delay
*/
export function debounce (callback, delay = 350) {
  let timerId;

  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => callback(...args), delay);
  };
}