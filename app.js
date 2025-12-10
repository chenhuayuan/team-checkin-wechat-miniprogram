App({
  globalData: {
    userInfo: null,
    teamInfo: null,
    openid: null
  },

  onLaunch() {
    // 获取用户信息
    this.getUserOpenId();
    
    // 检查本地存储的团队信息
    const teamInfo = wx.getStorageSync('teamInfo');
    if (teamInfo) {
      this.globalData.teamInfo = teamInfo;
    }
  },

  // 获取用户OpenID（实际项目中需要后端支持）
  getUserOpenId() {
    wx.login({
      success: (res) => {
        if (res.code) {
          // 实际项目中应该将code发送到后端换取openid
          // 这里模拟生成一个唯一ID
          const openid = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
          this.globalData.openid = openid;
          wx.setStorageSync('openid', openid);
        }
      }
    });
  },

  // 设置用户信息
  setUserInfo(userInfo) {
    this.globalData.userInfo = userInfo;
    wx.setStorageSync('userInfo', userInfo);
  },

  // 设置团队信息
  setTeamInfo(teamInfo) {
    this.globalData.teamInfo = teamInfo;
    wx.setStorageSync('teamInfo', teamInfo);
  },

  // 清除团队信息
  clearTeamInfo() {
    this.globalData.teamInfo = null;
    wx.removeStorageSync('teamInfo');
  }
})
