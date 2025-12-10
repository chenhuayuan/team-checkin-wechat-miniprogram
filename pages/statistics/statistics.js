const app = getApp()
const Storage = require('../../utils/storage')
const { showToast, showError, getRelativeTime } = require('../../utils/util')

Page({
  data: {
    hasTeam: false,
    teamInfo: null,
    tasks: [],
    taskTitles: [],
    selectedTaskIndex: 0,
    selectedTask: null,
    selectedTaskTitle: '',
    checkedInMembers: [],
    notCheckedInMembers: [],
    checkedInCount: 0,
    notCheckedInCount: 0,
    completionRate: 0
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const teamInfo = app.globalData.teamInfo || wx.getStorageSync('teamInfo')
    
    if (teamInfo) {
      // 更新团队信息
      const team = Storage.getTeamById(teamInfo.id)
      if (team) {
        app.setTeamInfo(team)
      }
      
      this.setData({
        hasTeam: true,
        teamInfo: team || teamInfo
      })
      this.loadTasks()
    } else {
      this.setData({
        hasTeam: false
      })
    }
  },

  loadTasks() {
    const teamInfo = this.data.teamInfo
    if (!teamInfo) return

    const tasks = Storage.getTasksByTeamId(teamInfo.id)
    
    if (tasks.length > 0) {
      const taskTitles = tasks.map(task => task.title)
      const selectedTaskIndex = 0
      
      this.setData({
        tasks,
        taskTitles,
        selectedTaskIndex,
        selectedTask: tasks[selectedTaskIndex],
        selectedTaskTitle: taskTitles[selectedTaskIndex]
      })
      this.loadStatistics()
    } else {
      this.setData({
        tasks: [],
        taskTitles: [],
        selectedTask: null,
        selectedTaskTitle: ''
      })
    }
  },

  onTaskChange(e) {
    const index = e.detail.value
    const task = this.data.tasks[index]
    
    this.setData({
      selectedTaskIndex: index,
      selectedTask: task,
      selectedTaskTitle: this.data.taskTitles[index]
    })
    this.loadStatistics()
  },

  loadStatistics() {
    const selectedTask = this.data.selectedTask
    const teamInfo = this.data.teamInfo
    
    if (!selectedTask || !teamInfo || !teamInfo.members) return

    const checkIns = Storage.getCheckInsByTaskId(selectedTask.id)
    const checkedInUserIds = new Set(checkIns.map(c => c.userId))
    
    // 已打卡成员
    const checkedInMembers = teamInfo.members.filter(member => {
      return checkedInUserIds.has(member.id)
    }).map(member => {
      const checkIn = checkIns.find(c => c.userId === member.id)
      return {
        ...member,
        checkInTime: checkIn ? getRelativeTime(checkIn.checkInTime) : ''
      }
    })

    // 未打卡成员
    const notCheckedInMembers = teamInfo.members.filter(member => {
      return !checkedInUserIds.has(member.id)
    })

    const checkedInCount = checkedInMembers.length
    const notCheckedInCount = notCheckedInMembers.length
    const totalMembers = teamInfo.members.length
    const completionRate = totalMembers > 0 ? Math.round((checkedInCount / totalMembers) * 100) : 0

    this.setData({
      checkedInMembers,
      notCheckedInMembers,
      checkedInCount,
      notCheckedInCount,
      completionRate
    })
  },

  // 一键提醒未打卡成员
  remindAll() {
    const notCheckedInMembers = this.data.notCheckedInMembers
    
    if (notCheckedInMembers.length === 0) {
      showToast('没有需要提醒的成员', 'none')
      return
    }

    // 模拟发送提醒
    wx.showModal({
      title: '提醒确认',
      content: `确定要提醒 ${notCheckedInMembers.length} 位未打卡成员吗？`,
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 在实际项目中，这里应该调用后端接口发送消息通知
          // 或者使用微信的订阅消息功能
          const names = notCheckedInMembers.map(m => m.nickName).join('、')
          
          wx.showLoading({
            title: '发送中...',
            mask: true
          })

          setTimeout(() => {
            wx.hideLoading()
            showToast('已发送提醒')
            
            // 显示详细信息
            setTimeout(() => {
              wx.showModal({
                title: '提醒已发送',
                content: `已向以下成员发送打卡提醒：\n${names}`,
                showCancel: false,
                confirmText: '知道了'
              })
            }, 500)
          }, 1000)
        }
      }
    })
  },

  // 跳转到首页
  goToIndex() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 跳转到任务页面
  goToTask() {
    wx.switchTab({
      url: '/pages/task/task'
    })
  }
})
