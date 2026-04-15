// pages/history/history.js
const storage = require('../../utils/storage');

Page({
  data: {
    matches: [],
    filter: 'all',
  },

  onShow() {
    this.loadMatches();
  },

  loadMatches() {
    const all = storage.getAllMatches();
    this.allMatches = all;
    this.applyFilter(this.data.filter);
  },

  applyFilter(filter) {
    const all = this.allMatches || [];
    const filtered = filter === 'all'
      ? all
      : all.filter(m => m.status === filter);

    const formatted = filtered.map(m => ({
      ...m,
      dateStr: formatDate(m.createdAt),
    }));
    this.setData({ matches: formatted, filter });
  },

  setFilter(e) {
    this.applyFilter(e.currentTarget.dataset.val);
  },

  viewMatch(e) {
    const { id, status } = e.currentTarget.dataset;
    if (status === 'playing') {
      const match = storage.getMatchById(id);
      getApp().globalData.currentMatch = match;
      wx.navigateTo({ url: '/pages/scoring/scoring' });
    } else {
      wx.navigateTo({ url: `/pages/result/result?id=${id}` });
    }
  },
});

function formatDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function pad(n) { return n < 10 ? '0' + n : n; }
