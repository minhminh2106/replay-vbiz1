export const Camera = {
  x: 0,
  y: 0,

  follow(entity, mapW, mapH, viewW, viewH) {
    this.x = entity.x - viewW / 2;
    this.y = entity.y - viewH / 2;
    this.x = Math.max(0, Math.min(this.x, mapW - viewW));
    this.y = Math.max(0, Math.min(this.y, mapH - viewH));
  },

  worldToScreen(wx, wy) {
    return { x: wx - this.x, y: wy - this.y };
  },
};
