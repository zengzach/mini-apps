// pages/home/home.js
const storage = require('../../utils/storage');

Page({
  data: {
    ongoingMatch: null,
    recentMatches: [],
  },

  onShow() {
    this.loadData();
  },

  loadData() {
    const ongoing = storage.getOngoingMatch();
    const all = storage.getAllMatches();

    // 格式化日期
    const recent = all.slice(0, 10).map(m => ({
      ...m,
      dateStr: formatDate(m.createdAt),
    }));

    this.setData({
      ongoingMatch: ongoing,
      recentMatches: recent,
    });
  },

  // 继续进行中的比赛
  continueMatch() {
    wx.navigateTo({ url: '/pages/scoring/scoring' });
  },

  // 开始新比赛
  startNewMatch() {
    if (this.data.ongoingMatch) {
      wx.showModal({
        title: '提示',
        content: '有一场比赛正在进行中，开始新比赛将放弃当前比赛，是否继续？',
        confirmText: '放弃并新建',
        confirmColor: '#e64340',
        success: (res) => {
          if (res.confirm) {
            storage.clearOngoing();
            getApp().globalData.currentMatch = null;
            wx.navigateTo({ url: '/pages/setup/setup' });
          }
        },
      });
    } else {
      wx.navigateTo({ url: '/pages/setup/setup' });
    }
  },

  // 查看比赛详情
  viewMatch(e) {
    const { id } = e.currentTarget.dataset;
    const match = storage.getMatchById(id);
    if (!match) return;

    if (match.status === 'playing') {
      // 恢复为当前比赛
      getApp().globalData.currentMatch = match;
      wx.navigateTo({ url: '/pages/scoring/scoring' });
    } else {
      wx.navigateTo({ url: `/pages/result/result?id=${id}` });
    }
  },

  // 跳转历史页
  goHistory() {
    wx.switchTab({ url: '/pages/history/history' });
  },
});

function formatDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const diff = now - d;
  if (diff < 60 * 60 * 1000) return '刚刚';
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 48 * 60 * 60 * 1000) return '昨天';
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}
