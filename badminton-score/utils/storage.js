/**
 * utils/storage.js
 * 本地数据持久化
 */

const KEYS = {
  MATCHES: 'bmt_matches',       // 所有比赛记录
  ONGOING: 'bmt_ongoing_id',    // 当前进行中的比赛ID
};

/**
 * 获取所有比赛记录（按时间倒序）
 */
function getAllMatches() {
  try {
    return wx.getStorageSync(KEYS.MATCHES) || [];
  } catch (e) {
    return [];
  }
}

/**
 * 保存/更新比赛
 */
function saveMatch(match) {
  try {
    const all = getAllMatches();
    const idx = all.findIndex(m => m.id === match.id);
    if (idx >= 0) {
      all[idx] = match;
    } else {
      all.unshift(match);
    }
    // 最多保留50条
    const trimmed = all.slice(0, 50);
    wx.setStorageSync(KEYS.MATCHES, trimmed);

    // 标记正在进行
    if (match.status === 'playing') {
      wx.setStorageSync(KEYS.ONGOING, match.id);
    }
  } catch (e) {
    console.error('saveMatch error', e);
  }
}

/**
 * 获取进行中的比赛
 */
function getOngoingMatch() {
  try {
    const id = wx.getStorageSync(KEYS.ONGOING);
    if (!id) return null;
    const all = getAllMatches();
    const match = all.find(m => m.id === id);
    return match && match.status === 'playing' ? match : null;
  } catch (e) {
    return null;
  }
}

/**
 * 清除"进行中"标记
 */
function clearOngoing() {
  try {
    wx.removeStorageSync(KEYS.ONGOING);
  } catch (e) {}
}

/**
 * 根据ID获取比赛
 */
function getMatchById(id) {
  const all = getAllMatches();
  return all.find(m => m.id === id) || null;
}

/**
 * 删除比赛记录
 */
function deleteMatch(id) {
  try {
    const all = getAllMatches().filter(m => m.id !== id);
    wx.setStorageSync(KEYS.MATCHES, all);
  } catch (e) {}
}

module.exports = {
  getAllMatches,
  saveMatch,
  getOngoingMatch,
  clearOngoing,
  getMatchById,
  deleteMatch,
};
