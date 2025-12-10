const app = getApp()
const Storage = require('../../utils/storage')
const { generateId, showToast, getRelativeTime } = require('../../utils/util')

Page({
  data: {
    taskId: '',
    task: {},
    checkIns: [],
    hasCheckedIn: false,
    totalMembers: 0,
    progress: 0,
    showCheckInModal: false,
    checkInRemark: ''
  },

  onLoad(options) {
    if (options.id) {
      this.setData({
        taskId: options.id
      })
      this.loadData()
    }
  },

  onShow() {
    if (this.data.taskId) {
      this.loadData()
    }
  },

  loadData() {
    const taskId = this.data.taskId
    const task = Storage.getTaskById(taskId)
    
    if (!task) {
      showToast('任务不存在', 'none')
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    const teamInfo = app.globalData.teamInfo || wx.getStorageSync('teamInfo')
    const userId = app.globalData.openid || wx.getStorageSync('openid')
    
    // 获取打卡记录
    const checkIns = Storage.getCheckInsByTaskId(taskId)
    const hasCheckedIn = Storage.hasUserCheckedIn(taskId, userId)
    
    // 处理打卡记录数据
    const processedCheckIns = checkIns.map(checkIn => {
      return {
        ...checkIn,
        checkInTime: getRelativeTime(checkIn.checkInTime)
      }
    }).sort((a, b) => new Date(a.checkInTime) - new Date(b.checkInTime))

    const totalMembers = teamInfo && teamInfo.members ? teamInfo.members.length : 1
    const progress = totalMembers > 0 ? Math.round((checkIns.length / totalMembers) * 100) : 0

    this.setData({
      task,
      checkIns: processedCheckIns,
      hasCheckedIn,
      totalMembers,
      progress
    })
  },

  // 显示打卡弹窗
  checkIn() {
    this.setData({
      showCheckInModal: true,
      checkInRemark: ''
    })
  },

  hideCheckInModal() {
    this.setData({
      showCheckInModal: false
    })
  },

  onRemarkInput(e) {
    this.setData({
      checkInRemark: e.detail.value
    })
  },

  // 确认打卡
  confirmCheckIn() {
    const userId = app.globalData.openid || wx.getStorageSync('openid')
    const userInfo = app.globalData.userInfo || wx.getStorageSync('userInfo')
    
    if (!userInfo) {
      showToast('请先完善用户信息', 'none')
      return
    }

    const checkIn = {
      id: generateId('checkin_'),
      taskId: this.data.taskId,
      userId: userId,
      userName: userInfo.nickName,
      userAvatar: userInfo.avatarUrl,
      remark: this.data.checkInRemark.trim(),
      checkInTime: new Date().toISOString()
    }

    Storage.saveCheckIn(checkIn)
    showToast('打卡成功')
    
    this.setData({
      showCheckInModal: false,
      hasCheckedIn: true
    })
    this.loadData()
  },

  stopPropagation() {
    // 阻止事件冒泡
  }
})
