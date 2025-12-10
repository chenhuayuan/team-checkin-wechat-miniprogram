const app = getApp()
const Storage = require('../../utils/storage')
const { showToast, formatDate } = require('../../utils/util')

Page({
  data: {
    teamInfo: {},
    isCreator: false,
    members: [],
    taskCount: 0,
    totalCheckIns: 0,
    avgCompletionRate: 0
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const teamInfo = app.globalData.teamInfo || wx.getStorageSync('teamInfo')
    
    if (!teamInfo) {
      showToast('请先加入团队', 'none')
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    // 获取最新的团队信息
    const team = Storage.getTeamById(teamInfo.id)
    if (team) {
      app.setTeamInfo(team)
    }

    const userId = app.globalData.openid || wx.getStorageSync('openid')
    const isCreator = teamInfo.creator === userId

    // 处理成员列表
    const members = (team && team.members ? team.members : []).map(member => {
      return {
        ...member,
        isCreator: member.id === teamInfo.creator,
        joinTime: this.formatJoinTime(member.joinTime)
      }
    })

    // 统计数据
    const tasks = Storage.getTasksByTeamId(teamInfo.id)
    const allCheckIns = Storage.getCheckIns()
    const teamCheckIns = allCheckIns.filter(c => {
      const task = Storage.getTaskById(c.taskId)
      return task && task.teamId === teamInfo.id
    })

    // 计算平均完成率
    let avgCompletionRate = 0
    if (tasks.length > 0) {
      const totalRate = tasks.reduce((sum, task) => {
        const taskCheckIns = Storage.getCheckInsByTaskId(task.id)
        const rate = members.length > 0 ? (taskCheckIns.length / members.length) * 100 : 0
        return sum + rate
      }, 0)
      avgCompletionRate = Math.round(totalRate / tasks.length)
    }

    this.setData({
      teamInfo: team || teamInfo,
      isCreator,
      members,
      taskCount: tasks.length,
      totalCheckIns: teamCheckIns.length,
      avgCompletionRate
    })
  },

  formatJoinTime(dateStr) {
    if (!dateStr) return '未知'
    const date = new Date(dateStr)
    return formatDate(date)
  },

  // 复制团队ID
  copyTeamId() {
    const teamId = this.data.teamInfo.id
    wx.setClipboardData({
      data: teamId,
      success: () => {
        showToast('团队ID已复制，快去分享给小伙伴吧！')
      }
    })
  },

  // 分享到微信
  onShareAppMessage() {
    const teamInfo = this.data.teamInfo
    return {
      title: `邀请你加入团队【${teamInfo.name}】`,
      path: `/pages/index/index?teamId=${teamInfo.id}&teamName=${encodeURIComponent(teamInfo.name)}`,
      imageUrl: '' // 可以设置分享图片
    }
  }
})
