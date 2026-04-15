// pages/result/result.js
const storage = require('../../utils/storage');
const badminton = require('../../utils/badminton');
const share = require('../../utils/share');

Page({
  data: {
    summary: null,
    dateStr: '',
  },

  onLoad(options) {
    const { id } = options;
    let match;

    if (id) {
      match = storage.getMatchById(id);
    }
    if (!match) {
      match = getApp().globalData.currentMatch;
    }
    if (!match) {
      wx.navigateBack();
      return;
    }

    const summary = badminton.getMatchSummary(match);
    const d = new Date(match.createdAt);
    const dateStr = `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`;

    this._match = match;
    this.setData({ summary, dateStr });
  },

  // 保存战报图片
  async saveImage() {
    wx.showLoading({ title: '生成图片中...' });
    try {
      const ctx = wx.createCanvasContext('shareCanvas', this);
      const tempPath = await share.drawShareCard(this.data.summary, 'shareCanvas', ctx);

      await new Promise((resolve, reject) => {
        wx.saveImageToPhotosAlbum({
          filePath: tempPath,
          success: resolve,
          fail: reject,
        });
      });

      wx.hideLoading();
      wx.showToast({ title: '已保存到相册', icon: 'success' });
    } catch (e) {
      wx.hideLoading();
      if (e.errMsg && e.errMsg.includes('auth')) {
        wx.showModal({
          title: '需要相册权限',
          content: '请在设置中允许访问相册',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) wx.openSetting();
          },
        });
      } else {
        wx.showToast({ title: '保存失败，请重试', icon: 'none' });
      }
    }
  },

  // 微信分享
  onShareAppMessage() {
    const s = this.data.summary;
    if (!s) return {};
    const winner = s.teams[s.winner].name;
    const score = `${s.setScores[0]}:${s.setScores[1]}`;
    return {
      title: `🏸 ${s.teams[0].name} vs ${s.teams[1].name}，${winner} ${score} 获胜！`,
      path: `/pages/result/result?id=${this._match.id}`,
    };
  },

  onShareTimeline() {
    const s = this.data.summary;
    if (!s) return {};
    return {
      title: `🏸 羽球战报：${s.teams[0].name} ${s.setScores[0]}:${s.setScores[1]} ${s.teams[1].name}`,
    };
  },

  startNew() {
    wx.redirectTo({ url: '/pages/setup/setup' });
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/home' });
  },
});
