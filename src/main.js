import { Game } from "./game.js";

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    throw new Error("Could not find #gameCanvas element.");
  }

  const game = new Game(canvas);
  game.start();

  // Expose for debugging in console if needed
  window.__GAME__ = game;
});
