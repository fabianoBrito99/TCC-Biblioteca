// A rotação CSS de 90° no sentido horário exige a transformação inversa do toque.
export function local(el: HTMLElement, clientX: number, clientY: number) {
  const b = el.getBoundingClientRect();
  return getComputedStyle(el).getPropertyValue("--girado").trim() === "1"
    ? { x: clientY - b.top, z: b.right - clientX }
    : { x: clientX - b.left, z: clientY - b.top };
}
