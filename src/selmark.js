// まな板などで選んでいる食材をわかりやすく：下に光る輪、上にチェックの印
{
  const _dpt = drawPiecesTop;
  const selR = (p, s) => { const sp = pieceSprite(p); const fm = sp && sp.pile ? (/^u/.test(sp.key) ? 1.4 : 1.15) : 1; return { rx: Math.max(18, p.fw * s * fm / 2 + 8), ry: Math.max(14, p.fh * s * fm / 2 + 8) }; };
  drawPiecesTop = function (g, list, s, ky, view) {
    const sel = (UI.sel && UI.sel.size && g.canvas === (typeof cv !== 'undefined' && cv)) ? list.filter(p => UI.sel.has(p.id)) : [];
    const t = (performance.now() % 1400) / 1400, pulse = .55 + .45 * Math.sin(t * Math.PI * 2);
    for (const p of sel) {
      const { rx, ry } = selR(p, s);
      g.save(); g.translate(p.x * s, p.y * s * ky); g.scale(1, ky);
      const gr = g.createRadialGradient(0, 0, Math.min(rx, ry) * .3, 0, 0, Math.max(rx, ry) * 1.1);
      gr.addColorStop(0, `rgba(255,214,90,${.55 * pulse + .2})`); gr.addColorStop(1, 'rgba(255,214,90,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rx * 1.15, ry * 1.15, 0, 0, 7); g.fill();
      g.restore();
    }
    _dpt(g, list, s, ky, view);
    for (const p of sel) {
      const { rx, ry } = selR(p, s);
      g.save(); g.translate(p.x * s, p.y * s * ky); g.scale(1, ky);
      g.strokeStyle = `rgba(255,200,60,${.7 + .3 * pulse})`; g.lineWidth = 3 / Math.max(.6, ky); g.shadowColor = 'rgba(255,190,40,.9)'; g.shadowBlur = 10;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.stroke(); g.shadowBlur = 0;
      const bx = rx * .78, by = -ry * .78, br = 10;
      g.fillStyle = '#ffb627'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = '#3a2500'; g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(bx - 4.5, by); g.lineTo(bx - 1, by + 3.6); g.lineTo(bx + 5, by - 3.8); g.stroke();
      g.restore();
    }
  };
}
