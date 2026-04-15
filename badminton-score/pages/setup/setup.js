// pages/setup/setup.js
Page({
  data: {
    teams: [
      { name: 'A 队' },
      { name: 'B 队' },
    ],
    config: {
      totalSets: 3,
      winScore: 21,
      maxScore: 30,
      deuce: true,
    },
    firstServe: 0,
  },

  onTeamInput(e) {
    const { team, field } = e.currentTarget.dataset;
    const key = `teams[${team}].${field}`;
    this.setData({ [key]: e.detail.value });
  },

  setTotalSets(e) {
    const val = parseInt(e.currentTarget.dataset.val);
    this.setData({ 'config.totalSets': val });
  },

  setWinScore(e) {
    const val = parseInt(e.currentTarget.dataset.val);
    const maxScore = val === 21 ? 30 : val + 4;
    this.setData({
      'config.winScore': val,
      'config.maxScore': maxScore,
    });
  },

  toggleDeuce(e) {
    this.setData({ 'config.deuce': e.detail.value });
  },

  setFirstServe(e) {
    const val = parseInt(e.currentTarget.dataset.val);
    this.setData({ firstServe: val });
  },

  startMatch() {
    const { teams, config, firstServe } = this.data;

    if (!teams[0].name.trim() || !teams[1].name.trim()) {
      wx.showToast({ title: '请填写两队队名', icon: 'none' });
      return;
    }

    const app = getApp();
    app.startMatch({
      teams: teams.map(t => ({ name: t.name.trim() })),
      config,
      firstServe,
    });

    wx.redirectTo({ url: '/pages/scoring/scoring' });
  },
});
