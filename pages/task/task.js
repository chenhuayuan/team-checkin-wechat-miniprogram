const app = getApp()
const Storage = require('../../utils/storage')
const { generateId, showToast, showError, formatDate } = require('../../utils/util')

Page({
  data: {
    hasTeam: false,
    isCreator: false,
    teamInfo: null,
    tasks: [],
    filteredTasks: [],
    filterType: 'all',
    emptyText: '暂无任务',
    showPublishModal: false,
    newTask: {
      title: '',
      description: '',
      deadline: ''
    },
    today: formatDate(new Date())
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const teamInfo = app.globalData.teamInfo || wx.getStorageSync('teamInfo')
    const userId = app.globalData.openid || wx.getStorageSync('openid')
    
    if (teamInfo) {
      // 更新团队信息
      const team = Storage.getTeamById(teamInfo.id)
      if (team) {
        app.setTeamInfo(team)
      }
      
      const isCreator = teamInfo.creator === userId
      
      this.setData({
        hasTeam: true,
        isCreator: isCreator,
        teamInfo: teamInfo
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
    const userId = app.globalData.openid || wx.getStorageSync('openid')
    
    // 处理任务数据
    const processedTasks = tasks.map(task => {
      const checkIns = Storage.getCheckInsByTaskId(task.id)
      const isChecked = Storage.hasUserCheckedIn(task.id, userId)
      const totalMembers = teamInfo.members ? teamInfo.members.length : 1
      const progress = totalMembers > 0 ? Math.round((checkIns.length / totalMembers) * 100) : 0
      
      return {
        ...task,
        checkInCount: checkIns.length,
        totalMembers: totalMembers,
        isChecked: isChecked,
        progress: progress,
        createTime: this.formatTime(task.createTime)
      }
    }).sort((a, b) => new Date(b.createTime) - new Date(a.createTime))

    this.setData({
      tasks: processedTasks
    })
    this.filterTasksData()
  },

  formatTime(dateStr) {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now - date
    
    const minute = 60 * 1000
    const hour = 60 * minute
    const day = 24 * hour
    
    if (diff < minute) {
      return '刚刚'
    } else if (diff < hour) {
      return Math.floor(diff / minute) + '分钟前'
    } else if (diff < day) {
      return Math.floor(diff / hour) + '小时前'
    } else if (diff < 7 * day) {
      return Math.floor(diff / day) + '天前'
    } else {
      return formatDate(date)
    }
  },

  // 筛选任务
  filterTasks(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      filterType: type
    })
    this.filterTasksData()
  },

  filterTasksData() {
    const { tasks, filterType } = this.data
    let filteredTasks = []
    let emptyText = '暂无任务'

    if (filterType === 'all') {
      filteredTasks = tasks
      emptyText = '暂无任务'
    } else if (filterType === 'pending') {
      filteredTasks = tasks.filter(t => !t.isChecked)
      emptyText = '暂无未打卡任务'
    } else if (filterType === 'completed') {
      filteredTasks = tasks.filter(t => t.isChecked)
      emptyText = '暂无已打卡任务'
    }

    this.setData({
      filteredTasks,
      emptyText
    })
  },

  // 显示发布任务弹窗
  showPublishModal() {
    this.setData({
      showPublishModal: true,
      newTask: {
        title: '',
        description: '',
        deadline: ''
      }
    })
  },

  hidePublishModal() {
    this.setData({
      showPublishModal: false
    })
  },

  onTitleInput(e) {
    this.setData({
      'newTask.title': e.detail.value
    })
  },

  onDescInput(e) {
    this.setData({
      'newTask.description': e.detail.value
    })
  },

  onDeadlineChange(e) {
    this.setData({
      'newTask.deadline': e.detail.value
    })
  },

  // 发布任务
  publishTask() {
    const { title, description, deadline } = this.data.newTask
    
    if (!title.trim()) {
      showError('请输入任务标题')
      return
    }

    if (!deadline) {
      showError('请选择截止时间')
      return
    }

    const teamInfo = this.data.teamInfo
    const userId = app.globalData.openid || wx.getStorageSync('openid')
    
    const task = {
      id: generateId('task_'),
      teamId: teamInfo.id,
      title: title.trim(),
      description: description.trim(),
      deadline: deadline,
      creator: userId,
      createTime: new Date().toISOString()
    }

    Storage.saveTask(task)
    showToast('发布任务成功')
    
    this.setData({
      showPublishModal: false
    })
    this.loadTasks()
  },

  // 跳转到打卡页面
  goToCheckIn(e) {
    const taskId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/checkin/checkin?id=${taskId}`
    })
  },

  // 跳转到首页
  goToIndex() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  stopPropagation() {
    // 阻止事件冒泡
  }
})
