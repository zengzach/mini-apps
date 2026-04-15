// app.js
const storage = require('./utils/storage');

App({
  globalData: {
    currentMatch: null,   // 当前进行中的比赛
    userInfo: null,
  },

  onLaunch() {
    // 恢复进行中的比赛
    const ongoing = storage.getOngoingMatch();
    if (ongoing) {
      this.globalData.currentMatch = ongoing;
    }
  },

  // 全局：开始新比赛
  startMatch(config) {
    const match = this.createMatch(config);
    this.globalData.currentMatch = match;
    storage.saveMatch(match);
    return match;
  },

  // 全局：更新比赛状态
  updateMatch(match) {
    this.globalData.currentMatch = match;
    storage.saveMatch(match);
  },

  // 全局：结束比赛
  finishMatch(match) {
    match.status = 'finished';
    match.finishedAt = Date.now();
    this.globalData.currentMatch = null;
    storage.saveMatch(match);
    storage.clearOngoing();
  },

  createMatch(config) {
    return {
      id: Date.now().toString(),
      createdAt: Date.now(),
      status: 'playing',
      teams: config.teams,
      config: {
        totalSets: config.totalSets || 3,
        winScore: config.winScore || 21,
        maxScore: config.maxScore || 30,
        deuce: config.deuce !== false,
      },
      sets: [createEmptySet(0, config.firstServe || 0)],
      setScores: [0, 0],
      currentSet: 0,
      winner: null,
    };
  },
});

function createEmptySet(index, serve) {
  return {
    setIndex: index,
    scores: [0, 0],
    rally: [],
    serve: serve,
    sideChanged: false,
    winner: null,
  };
}
