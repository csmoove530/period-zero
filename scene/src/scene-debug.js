/** Dev overlay for ?scene=1: flat blocks and anchor lines, so a layer author can see the shared city. */
export function drawSceneDebug(ctx, scene, viewport) {
  const { width, height } = viewport;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = 'rgba(8, 12, 22, 0.35)';
  ctx.fillRect(0, scene.bay.top, width, scene.bay.bottom - scene.bay.top);
  const shade = ['rgba(150,170,200,0.45)', 'rgba(110,130,165,0.55)', 'rgba(80,95,130,0.65)', 'rgba(50,60,90,0.8)'];
  for (const b of scene.buildings) {
    ctx.fillStyle = b.kind === 'tower' ? 'rgba(255, 196, 110, 0.95)' : shade[b.depth];
    ctx.fillRect(b.x, b.y, b.width, b.bottom - b.y);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, scene.horizonY); ctx.lineTo(width, scene.horizonY);
  ctx.moveTo(scene.market.vanishX, scene.market.vanishY);
  ctx.lineTo(scene.market.bottomX0, scene.market.bottomY);
  ctx.moveTo(scene.market.vanishX, scene.market.vanishY);
  ctx.lineTo(scene.market.bottomX1, scene.market.bottomY);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 120, 90, 0.9)';
  ctx.fillRect(scene.sutro.x - 2, scene.sutro.top, 4, scene.sutro.base - scene.sutro.top);
  ctx.strokeStyle = 'rgba(120, 220, 255, 0.8)';
  ctx.beginPath();
  ctx.moveTo(scene.bayBridge.x0, scene.bayBridge.deckY0); ctx.lineTo(scene.bayBridge.x1, scene.bayBridge.deckY1);
  ctx.stroke();
  ctx.fillStyle = 'rgba(10,14,20,0.75)';
  ctx.fillRect(0, scene.foregroundTopY, width, height - scene.foregroundTopY);
  ctx.restore();
}
