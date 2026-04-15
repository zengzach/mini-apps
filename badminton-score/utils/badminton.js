/**
 * utils/badminton.js
 * 羽毛球计分核心引擎 — 纯函数设计，支持撤销
 */

/**
 * 深拷贝比赛对象
 */
function cloneMatch(match) {
  return JSON.parse(JSON.stringify(match));
}

/**
 * 获取当前局
 */
function getCurrentSet(match) {
  return match.sets[match.currentSet];
}

/**
 * 检查当前局是否有获胜方
 * @returns {number|null} 0 / 1 / null
 */
function checkSetWinner(scores, config) {
  const [a, b] = scores;
  const { winScore, maxScore, deuce } = config;

  if (deuce) {
    if (a >= winScore && a - b >= 2) return 0;
    if (b >= winScore && b - a >= 2) return 1;
    if (a >= maxScore) return 0; // 30分封顶
    if (b >= maxScore) return 1;
  } else {
    if (a >= winScore) return 0;
    if (b >= winScore) return 1;
  }
  return null;
}

/**
 * 检查整场比赛是否有获胜方
 * @returns {number|null}
 */
function checkMatchWinner(setScores, config) {
  const needed = Math.ceil(config.totalSets / 2); // 三局两胜→2
  if (setScores[0] >= needed) return 0;
  if (setScores[1] >= needed) return 1;
  return null;
}

/**
 * 得分 — 核心函数
 * @param {Object} match 当前比赛状态
 * @param {number} teamIndex 得分队伍 0 or 1
 * @returns {{ match: Object, events: Array }}
 */
function addPoint(match, teamIndex) {
  const m = cloneMatch(match);
  const set = getCurrentSet(m);
  const events = [];

  // 加分
  set.scores[teamIndex]++;

  // 得分方获得发球权
  set.serve = teamIndex;

  // 记录本分
  set.rally.push({
    team: teamIndex,
    time: Date.now(),
    scores: [...set.scores],
    serve: set.serve,
  });

  // 检查换边（11分时，且还未换边）
  const maxScore = Math.max(...set.scores);
  if (maxScore === 11 && !set.sideChanged && set.setIndex > 0) {
    // 第二/三局11分换边
    set.sideChanged = true;
    events.push({ type: 'SIDE_CHANGE' });
  }
  // 决胜局（第三局）11分换边
  if (
    m.config.totalSets === 3 &&
    set.setIndex === 2 &&
    maxScore === 11 &&
    !set.sideChanged
  ) {
    set.sideChanged = true;
    events.push({ type: 'SIDE_CHANGE' });
  }

  // 检查局胜利
  const setWinner = checkSetWinner(set.scores, m.config);
  if (setWinner !== null) {
    set.winner = setWinner;
    m.setScores[setWinner]++;
    events.push({ type: 'SET_WIN', team: setWinner, setIndex: set.setIndex });

    // 检查比赛胜利
    const matchWinner = checkMatchWinner(m.setScores, m.config);
    if (matchWinner !== null) {
      m.winner = matchWinner;
      m.status = 'finished';
      events.push({ type: 'MATCH_WIN', team: matchWinner });
    } else {
      // 开启下一局
      const nextSetIndex = m.currentSet + 1;
      // 下一局由本局胜者发球
      const nextServe = setWinner;
      m.sets.push({
        setIndex: nextSetIndex,
        scores: [0, 0],
        rally: [],
        serve: nextServe,
        sideChanged: false,
        winner: null,
      });
      m.currentSet = nextSetIndex;
      events.push({ type: 'NEW_SET', setIndex: nextSetIndex, serve: nextServe });
    }
  }

  return { match: m, events };
}

/**
 * 撤销上一分
 * @param {Object} match
 * @returns {Object} 撤销后的比赛状态
 */
function undoPoint(match) {
  const m = cloneMatch(match);
  let set = getCurrentSet(m);

  if (set.rally.length === 0) {
    // 当前局没有记录，回退到上一局
    if (m.currentSet === 0) return m; // 第一局第一分，无法撤销

    // 回退局
    m.sets.pop();
    m.currentSet--;
    const prevSet = getCurrentSet(m);
    prevSet.winner = null;
    m.setScores[0] = m.sets.filter(s => s.winner === 0).length;
    m.setScores[1] = m.sets.filter(s => s.winner === 1).length;
    m.winner = null;
    m.status = 'playing';
    set = prevSet;
  }

  // 撤销本局最后一分
  const last = set.rally.pop();
  if (!last) return m;

  set.scores[last.team]--;

  // 恢复发球权（看倒数第二条记录）
  if (set.rally.length > 0) {
    set.serve = set.rally[set.rally.length - 1].serve;
  } else {
    // 回到局初发球方（sets第一条记录前）
    set.serve = set.setIndex === 0
      ? (match.config.firstServe || 0)
      : match.sets[set.setIndex - 1].winner;
  }

  // 恢复换边状态
  const maxScore = Math.max(...set.scores);
  if (maxScore < 11) {
    set.sideChanged = false;
  }

  return m;
}

/**
 * 获取比赛摘要（用于结果页/分享）
 */
function getMatchSummary(match) {
  const teams = match.teams;
  const winner = match.winner;
  const setScores = match.setScores;

  const setDetails = match.sets.map(s => ({
    scores: s.scores,
    winner: s.winner,
    rallyCount: s.rally.length,
  }));

  const duration = match.finishedAt
    ? Math.round((match.finishedAt - match.createdAt) / 1000 / 60)
    : null;

  return {
    teams,
    winner,
    setScores,
    setDetails,
    duration,
    totalPoints: match.sets.reduce((sum, s) => sum + s.rally.length, 0),
  };
}

module.exports = {
  addPoint,
  undoPoint,
  checkSetWinner,
  checkMatchWinner,
  getCurrentSet,
  getMatchSummary,
  cloneMatch,
};
