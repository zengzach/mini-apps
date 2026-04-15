// pages/scoring/scoring.js
const badminton = require('../../utils/badminton');
const storage = require('../../utils/storage');

Page({
  data: {
    // 显示用数据
    teams: [{ name: 'A队' }, { name: 'B队' }],
    scores: [0, 0],
    setScores: [0, 0],
    serve: 0,
    currentSetIndex: 0,
    setHistory: [],        // 已结束的局
    recentRally: [],       // 最近20分（用于底部点阵）

    // 弹窗控制
    showSideChangeModal: false,
    showSetWinModal: false,
    showMatchWinModal: false,
    setWinTeamName: '',
    setWinSetIndex: 0,
    matchWinTeamName: '',
  },

  onLoad() {
    this.loadMatch();
  },

  onShow() {
    this.loadMatch();
  },

  // 加载当前比赛状态
  loadMatch() {
    const app = getApp();
    const match = app.globalData.currentMatch;
    if (!match) {
      wx.redirectTo({ url: '/pages/home/home' });
      return;
    }
    this._match = match;
    this.syncView(match);
  },

  // 将match状态同步到视图
  syncView(match) {
    const set = badminton.getCurrentSet(match);
    const setHistory = match.sets
      .filter(s => s.winner !== null)
      .map(s => ({ scores: s.scores, winner: s.winner }));

    const recentRally = (set.rally || []).slice(-20).map(r => ({ team: r.team }));

    this.setData({
      teams: match.teams,
      scores: [...set.scores],
      setScores: [...match.setScores],
      serve: set.serve,
      currentSetIndex: match.currentSet,
      setHistory,
      recentRally,
    });
  },

  // 得分
  addPoint(e) {
    const teamIndex = parseInt(e.currentTarget.dataset.team);
    if (!this._match || this._match.status === 'finished') return;

    // 防抖
    if (this._scoring) return;
    this._scoring = true;
    setTimeout(() => { this._scoring = false; }, 300);

    const { match, events } = badminton.addPoint(this._match, teamIndex);
    this._match = match;
    getApp().updateMatch(match);
    this.syncView(match);

    // 处理事件
    this.handleEvents(events, match);
  },

  handleEvents(events, match) {
    for (const ev of events) {
      if (ev.type === 'SIDE_CHANGE') {
        this.setData({ showSideChangeModal: true });
        wx.vibrateShort({ type: 'medium' });
        break; // 先显示换边，其他事件在关闭后处理
      }
      if (ev.type === 'SET_WIN') {
        this._pendingEvents = events;
        this.setData({
          showSetWinModal: true,
          setWinTeamName: match.teams[ev.team].name,
          setWinSetIndex: ev.setIndex,
          // 显示本局最终比分
          scores: match.sets[ev.setIndex].scores,
        });
        wx.vibrateShort({ type: 'heavy' });
        return;
      }
      if (ev.type === 'MATCH_WIN') {
        this._pendingEvents = null;
        const app = getApp();
        app.finishMatch(match);
        this.setData({
          showMatchWinModal: true,
          matchWinTeamName: match.teams[ev.team].name,
        });
        wx.vibrateShort({ type: 'heavy' });
        return;
      }
    }
  },

  // 撤销
  undoPoint() {
    if (!this._match) return;
    if (this._match.sets[0].rally.length === 0 && this._match.currentSet === 0) {
      wx.showToast({ title: '没有可撤销的得分', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '撤销上一分',
      content: '确认撤销上一分吗？',
      confirmText: '确认撤销',
      success: (res) => {
        if (res.confirm) {
          const newMatch = badminton.undoPoint(this._match);
          this._match = newMatch;
          getApp().updateMatch(newMatch);
          this.syncView(newMatch);
          wx.vibrateShort({ type: 'light' });
        }
      },
    });
  },

  // 关闭换边弹窗
  dismissSideChange() {
    this.setData({ showSideChangeModal: false });
  },

  // 关闭局胜弹窗，进入下一局
  dismissSetWin() {
    this.setData({ showSetWinModal: false });
    this.syncView(this._match);
  },

  // 比赛结束 → 战报
  goResult() {
    const id = this._match ? this._match.id : null;
    if (id) {
      wx.redirectTo({ url: `/pages/result/result?id=${id}` });
    }
  },

  // 返回首页
  goHome() {
    wx.switchTab({ url: '/pages/home/home' });
  },

  // 菜单
  showMenu() {
    wx.showActionSheet({
      itemList: ['结束比赛', '重置本局', '比赛设置'],
      success: (res) => {
        if (res.tapIndex === 0) this.endMatch();
        if (res.tapIndex === 1) this.resetCurrentSet();
      },
    });
  },

  endMatch() {
    wx.showModal({
      title: '结束比赛',
      content: '确认提前结束比赛吗？',
      confirmText: '结束',
      confirmColor: '#e64340',
      success: (res) => {
        if (res.confirm) {
          const app = getApp();
          app.finishMatch(this._match);
          wx.redirectTo({
            url: `/pages/result/result?id=${this._match.id}`,
          });
        }
      },
    });
  },

  resetCurrentSet() {
    wx.showModal({
      title: '重置本局',
      content: '确认重置当前局的所有得分吗？',
      confirmText: '重置',
      confirmColor: '#e64340',
      success: (res) => {
        if (!res.confirm) return;
        const m = badminton.cloneMatch(this._match);
        const set = badminton.getCurrentSet(m);
        set.scores = [0, 0];
        set.rally = [];
        set.sideChanged = false;
        this._match = m;
        getApp().updateMatch(m);
        this.syncView(m);
      },
    });
  },

  onUnload() {
    // 离开时保存
    if (this._match && this._match.status === 'playing') {
      storage.saveMatch(this._match);
    }
  },
});
