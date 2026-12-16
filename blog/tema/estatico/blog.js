// Rastro de brilhinhos do mouse.
if (matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
  let ultimo = 0;
  document.addEventListener("mousemove", (evento) => {
    if (evento.timeStamp - ultimo < 60) return;
    ultimo = evento.timeStamp;
    const brilho = document.createElement("i");
    brilho.className = "brilho";
    brilho.style.left = `${evento.clientX + 6 + Math.random() * 10}px`;
    brilho.style.top = `${evento.clientY + 6 + Math.random() * 10}px`;
    brilho.addEventListener("animationend", () => brilho.remove());
    document.body.append(brilho);
  });
}
