const app = getApp()
const Storage = require('../../utils/storage')
const { showToast, showError, showConfirm } = require('../../utils/util')

Page({
  data: {
    hasTeam: false,
    isCreator: false,
    userInfo: {},
    teamInfo: null,
    openid: '',
    taskCount: 0,
    checkInCount: 0
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const teamInfo = app.globalData.teamInfo || wx.getStorageSync('teamInfo')
    const userInfo = app.globalData.userInfo || wx.getStorageSync('userInfo')
    const openid = app.globalData.openid || wx.getStorageSync('openid')
    const userId = openid

    if (teamInfo) {
      // 更新团队信息
      const team = Storage.getTeamById(teamInfo.id)
      if (team) {
        teamInfo.memberCount = team.members ? team.members.length : 1
        app.setTeamInfo(teamInfo)
      }
      
      const isCreator = teamInfo.creator === userId
      
      // 统计任务数
      const tasks = Storage.getTasksByTeamId(teamInfo.id)
      
      // 统计该用户的打卡次数
      const allCheckIns = Storage.getCheckIns()
      const userCheckIns = allCheckIns.filter(c => c.userId === userId)
      
      this.setData({
        hasTeam: true,
        isCreator: isCreator,
        teamInfo: teamInfo,
        userInfo: userInfo || {},
        openid: openid,
        taskCount: tasks.length,
        checkInCount: userCheckIns.length
      })
    } else {
      this.setData({
        hasTeam: false,
        userInfo: userInfo || {},
        openid: openid
      })
    }
  },

  // 复制团队ID
  copyTeamId(e) {
    e.stopPropagation()
    const teamId = this.data.teamInfo.id
    wx.setClipboardData({
      data: teamId,
      success: () => {
        showToast('团队ID已复制')
      }
    })
  },

  // 跳转到团队管理页面
  goToTeam() {
    wx.navigateTo({
      url: '/pages/team/team'
    })
  },

  // 清除数据
  async clearData() {
    try {
      await showConfirm('确定要清除所有本地数据吗？此操作不可恢复。', '警告')
      Storage.clearAll()
      app.clearTeamInfo()
      app.globalData.userInfo = null
      showToast('数据已清除')
      this.loadData()
    } catch (e) {
      // 用户取消
    }
  },

  // 关于我们
  showAbout() {
    wx.showModal({
      title: '关于团队打卡',
      content: '团队打卡小程序 v1.0\n\n一款简单高效的团队任务打卡工具，支持任务发布、打卡接龙、数据统计等功能。\n\n帮助团队更好地协作与管理。',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  // 退出团队
  async exitTeam() {
    try {
      await showConfirm('确定要退出团队吗？', '退出确认')
      app.clearTeamInfo()
      showToast('已退出团队')
      this.loadData()
      
      // 跳转到首页
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/index/index'
        })
      }, 1500)
    } catch (e) {
      // 用户取消
    }
  },

  // 分享到微信
  onShareAppMessage() {
    const teamInfo = this.data.teamInfo
    if (!teamInfo) {
      return {
        title: '团队打卡小程序',
        path: '/pages/index/index'
      }
    }
    
    return {
      title: `邀请你加入团队【${teamInfo.name}】`,
      path: `/pages/index/index?teamId=${teamInfo.id}&teamName=${encodeURIComponent(teamInfo.name)}`,
      imageUrl: '' // 可以设置分享图片
    }
  }
})
