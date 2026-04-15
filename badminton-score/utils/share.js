/**
 * utils/share.js
 * 战报图片生成（Canvas）
 */

/**
 * 生成战报图片并返回临时路径
 * @param {Object} summary  getMatchSummary 返回的摘要
 * @param {string} canvasId Canvas组件的id
 * @param {Object} ctx      wx.createCanvasContext(canvasId)
 */
function drawShareCard(summary, canvasId, ctx) {
  return new Promise((resolve, reject) => {
    const W = 630, H = 900; // rpx 等效像素

    // 背景
    ctx.setFillStyle('#1a1a2e');
    ctx.fillRect(0, 0, W, H);

    // 顶部绿色渐变装饰
    const grad = ctx.createLinearGradient(0, 0, W, 200);
    grad.addColorStop(0, '#1AAD19');
    grad.addColorStop(1, '#0d7a0d');
    ctx.setFillStyle(grad);
    ctx.fillRect(0, 0, W, 200);

    // 标题
    ctx.setFillStyle('#ffffff');
    ctx.setFontSize(40);
    ctx.setTextAlign('center');
    ctx.fillText('🏸 羽球战报', W / 2, 80);

    // 时间
    ctx.setFontSize(24);
    ctx.setFillStyle('rgba(255,255,255,0.8)');
    const date = new Date();
    ctx.fillText(
      `${date.getFullYear()}.${date.getMonth()+1}.${date.getDate()}`,
      W / 2,
      130
    );

    // 大比分区域
    ctx.setFillStyle('#ffffff');
    ctx.fillRoundRect(40, 220, W - 80, 200, 20);

    // 队名 A
    ctx.setFillStyle('#333');
    ctx.setFontSize(32);
    ctx.setTextAlign('center');
    ctx.fillText(summary.teams[0].name, W / 4, 290);

    // 队名 B
    ctx.fillText(summary.teams[1].name, (W * 3) / 4, 290);

    // 大比分
    ctx.setFontSize(80);
    ctx.setFillStyle(summary.winner === 0 ? '#1AAD19' : '#333');
    ctx.fillText(summary.setScores[0].toString(), W / 4, 390);

    ctx.setFontSize(48);
    ctx.setFillStyle('#999');
    ctx.fillText(':', W / 2, 390);

    ctx.setFontSize(80);
    ctx.setFillStyle(summary.winner === 1 ? '#1AAD19' : '#333');
    ctx.fillText(summary.setScores[1].toString(), (W * 3) / 4, 390);

    // 胜者标签
    ctx.setFontSize(26);
    ctx.setFillStyle('#1AAD19');
    ctx.fillText(
      `🏆 ${summary.teams[summary.winner].name} 获胜`,
      W / 2,
      450
    );

    // 各局比分
    let y = 500;
    summary.setDetails.forEach((s, i) => {
      if (!s.scores) return;
      ctx.setFillStyle('#f8f8f8');
      ctx.fillRoundRect(40, y, W - 80, 70, 10);

      ctx.setFontSize(26);
      ctx.setFillStyle('#666');
      ctx.setTextAlign('left');
      ctx.fillText(`第 ${i + 1} 局`, 80, y + 44);

      ctx.setTextAlign('center');
      ctx.setFillStyle(s.winner === 0 ? '#1AAD19' : '#333');
      ctx.fillText(s.scores[0].toString(), W / 2 - 60, y + 44);

      ctx.setFillStyle('#999');
      ctx.fillText('-', W / 2, y + 44);

      ctx.setFillStyle(s.winner === 1 ? '#1AAD19' : '#333');
      ctx.fillText(s.scores[1].toString(), W / 2 + 60, y + 44);

      y += 90;
    });

    // 比赛统计
    y += 20;
    ctx.setFillStyle('#ffffff');
    ctx.setFontSize(24);
    ctx.setTextAlign('center');
    ctx.setFillStyle('rgba(255,255,255,0.6)');
    if (summary.duration) {
      ctx.fillText(`共 ${summary.totalPoints} 分 · 用时约 ${summary.duration} 分钟`, W / 2, y);
    } else {
      ctx.fillText(`共 ${summary.totalPoints} 分`, W / 2, y);
    }

    // 底部水印
    ctx.setFontSize(22);
    ctx.setFillStyle('rgba(255,255,255,0.3)');
    ctx.fillText('羽球计分小程序', W / 2, H - 40);

    ctx.draw(false, () => {
      wx.canvasToTempFilePath({
        canvasId,
        x: 0,
        y: 0,
        width: W,
        height: H,
        destWidth: W * 2,
        destHeight: H * 2,
        fileType: 'jpg',
        quality: 0.92,
        success: (res) => resolve(res.tempFilePath),
        fail: reject,
      });
    });
  });
}

module.exports = { drawShareCard };
