const app = getApp()
const Storage = require('../../utils/storage')
const { generateId, showToast, showError, showConfirm, formatDate } = require('../../utils/util')

Page({
  data: {
    hasTeam: false,
    teamInfo: null,
    userInfo: null,
    recentTasks: [],
    showJoinModal: false,
    showCreateModal: false,
    showNameModal: false,
    showTeamListModal: false,
    joinTeamId: '',
    userName: '',
    currentAction: '', // 'join' or 'create'
    tempTeamData: null, // 临时保存团队数据
    availableTeams: [], // 可加入的团队列表
    sharedTeamId: '', // 分享进来的团队ID
    sharedTeamName: '', // 分享进来的团队名称
    newTeam: {
      name: '',
      description: ''
    }
  },

  onLoad(options) {
    // 处理从分享链接进入
    if (options.teamId) {
      this.setData({
        sharedTeamId: options.teamId,
        sharedTeamName: decodeURIComponent(options.teamName || '')
      })
    }
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const teamInfo = app.globalData.teamInfo || wx.getStorageSync('teamInfo')
    const userInfo = app.globalData.userInfo || wx.getStorageSync('userInfo')
    
    if (teamInfo) {
      // 更新团队成员数量
      const team = Storage.getTeamById(teamInfo.id)
      if (team) {
        teamInfo.memberCount = team.members ? team.members.length : 1
        app.setTeamInfo(teamInfo)
      }
      
      this.setData({
        hasTeam: true,
        teamInfo: teamInfo,
        userInfo: userInfo || {}
      })
      this.loadRecentTasks()
    } else {
      this.setData({
        hasTeam: false
      })
      
      // 如果是从分享链接进入，自动弹出加入确认
      if (this.data.sharedTeamId) {
        this.showSharedTeamJoin()
      }
    }
  },

  // 显示分享团队加入确认
  showSharedTeamJoin() {
    const { sharedTeamId, sharedTeamName } = this.data
    const team = Storage.getTeamById(sharedTeamId)
    
    if (!team) {
      showError('团队不存在或已解散')
      return
    }

    wx.showModal({
      title: '加入团队',
      content: `${sharedTeamName || team.name}\n邀请你加入团队，是否立即加入？`,
      confirmText: '立即加入',
      cancelText: '稍后再说',
      success: (res) => {
        if (res.confirm) {
          // 直接调用加入逻辑
          this.joinSharedTeam(team)
        }
      }
    })
  },

  // 加入分享的团队
  joinSharedTeam(team) {
    const userId = app.globalData.openid || wx.getStorageSync('openid')
    
    // 检查是否已经是成员
    if (team.members && team.members.some(m => m.id === userId)) {
      showError('你已经是该团队成员')
      return
    }

    // 获取微信头像
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        this.setData({
          showNameModal: true,
          currentAction: 'join',
          tempTeamData: {
            team: team,
            avatarUrl: res.userInfo.avatarUrl
          },
          userName: ''
        })
      },
      fail: () => {
        showError('需要授权才能加入团队')
      }
    })
  },

  loadRecentTasks() {
    const teamInfo = this.data.teamInfo
    if (!teamInfo) return

    const tasks = Storage.getTasksByTeamId(teamInfo.id)
    const userId = app.globalData.openid || wx.getStorageSync('openid')
    
    // 获取最近3个任务
    const recentTasks = tasks.slice(-3).reverse().map(task => {
      const checkIns = Storage.getCheckInsByTaskId(task.id)
      const isChecked = Storage.hasUserCheckedIn(task.id, userId)
      
      return {
        ...task,
        checkInCount: checkIns.length,
        totalMembers: teamInfo.memberCount || 1,
        isChecked: isChecked
      }
    })

    this.setData({
      recentTasks
    })
  },

  // 显示加入团队弹窗
  showJoinTeam() {
    // 加载所有可用的团队
    const allTeams = Storage.getTeams()
    const userId = app.globalData.openid || wx.getStorageSync('openid')
    
    // 过滤掉当前用户已经加入的团队，并格式化时间
    const availableTeams = allTeams.filter(team => {
      if (!team.members) return true
      return !team.members.some(m => m.id === userId)
    }).map(team => {
      return {
        ...team,
        createTime: formatDate(new Date(team.createTime))
      }
    })

    this.setData({
      showTeamListModal: true,
      availableTeams: availableTeams
    })
  },

  hideTeamListModal() {
    this.setData({
      showTeamListModal: false
    })
  },

  // 显示输入团队ID弹窗
  showInputTeamId() {
    this.setData({
      showTeamListModal: false,
      showJoinModal: true,
      joinTeamId: ''
    })
  },

  hideJoinTeam() {
    this.setData({
      showJoinModal: false
    })
  },

  onJoinTeamIdInput(e) {
    this.setData({
      joinTeamId: e.detail.value
    })
  },

  // 从列表选择团队
  selectTeam(e) {
    const teamId = e.currentTarget.dataset.id
    const team = Storage.getTeamById(teamId)
    
    if (!team) {
      showError('团队不存在')
      return
    }

    const userId = app.globalData.openid || wx.getStorageSync('openid')
    
    // 再次检查是否已是成员
    if (team.members && team.members.some(m => m.id === userId)) {
      showError('你已经是该团队成员')
      return
    }

    // 获取微信头像
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        this.setData({
          showTeamListModal: false,
          showNameModal: true,
          currentAction: 'join',
          tempTeamData: {
            team: team,
            avatarUrl: res.userInfo.avatarUrl
          },
          userName: ''
        })
      },
      fail: () => {
        showError('需要授权才能加入团队')
      }
    })
  },

  // 加入团队
  joinTeam() {
    const teamId = this.data.joinTeamId.trim()
    if (!teamId) {
      showError('请输入团队ID')
      return
    }

    const team = Storage.getTeamById(teamId)
    if (!team) {
      showError('团队不存在')
      return
    }

    const userId = app.globalData.openid || wx.getStorageSync('openid')
    
    // 检查是否已经是成员
    if (team.members && team.members.some(m => m.id === userId)) {
      showError('你已经是该团队成员')
      return
    }

    // 获取微信头像
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        // 保存临时数据，显示填写姓名弹窗
        this.setData({
          showJoinModal: false,
          showNameModal: true,
          currentAction: 'join',
          tempTeamData: {
            team: team,
            avatarUrl: res.userInfo.avatarUrl
          },
          userName: ''
        })
      },
      fail: () => {
        showError('需要授权才能加入团队')
      }
    })
  },

  // 显示创建团队弹窗
  showCreateTeam() {
    this.setData({
      showCreateModal: true,
      showTeamListModal: false,
      newTeam: {
        name: '',
        description: ''
      }
    })
  },

  hideCreateTeam() {
    this.setData({
      showCreateModal: false
    })
  },

  onTeamNameInput(e) {
    this.setData({
      'newTeam.name': e.detail.value
    })
  },

  onTeamDescInput(e) {
    this.setData({
      'newTeam.description': e.detail.value
    })
  },

  // 创建团队
  createTeam() {
    const { name, description } = this.data.newTeam
    if (!name.trim()) {
      showError('请输入团队名称')
      return
    }

    // 获取微信头像
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        // 保存临时数据，显示填写姓名弹窗
        this.setData({
          showCreateModal: false,
          showNameModal: true,
          currentAction: 'create',
          tempTeamData: {
            name: name.trim(),
            description: description.trim(),
            avatarUrl: res.userInfo.avatarUrl
          },
          userName: ''
        })
      },
      fail: () => {
        showError('需要授权才能创建团队')
      }
    })
  },

  // 退出团队
  async exitTeam() {
    try {
      await showConfirm('确定要退出团队吗？')
      app.clearTeamInfo()
      showToast('已退出团队')
      this.loadData()
    } catch (e) {
      // 用户取消
    }
  },

  // 跳转到任务页面
  goToTask() {
    wx.switchTab({
      url: '/pages/task/task'
    })
  },

  // 跳转到打卡页面
  goToCheckIn(e) {
    const taskId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/checkin/checkin?id=${taskId}`
    })
  },

  // 显示/隐藏姓名弹窗
  hideNameModal() {
    this.setData({
      showNameModal: false,
      userName: '',
      tempTeamData: null
    })
  },

  onUserNameInput(e) {
    this.setData({
      userName: e.detail.value
    })
  },

  // 确认姓名并完成操作
  confirmName() {
    const userName = this.data.userName.trim()
    if (!userName) {
      showError('请输入您的姓名')
      return
    }

    if (userName.length < 2) {
      showError('姓名至少2个字符')
      return
    }

    const { currentAction, tempTeamData } = this.data
    const userId = app.globalData.openid || wx.getStorageSync('openid')

    // 保存用户信息
    const userInfo = {
      nickName: userName,
      avatarUrl: tempTeamData.avatarUrl
    }
    app.setUserInfo(userInfo)

    const user = {
      id: userId,
      nickName: userName,
      avatarUrl: tempTeamData.avatarUrl,
      joinTime: new Date().toISOString()
    }
    Storage.saveUser(user)

    if (currentAction === 'create') {
      // 创建团队
      const team = {
        id: generateId('team_'),
        name: tempTeamData.name,
        description: tempTeamData.description,
        creator: userId,
        members: [user],
        createTime: new Date().toISOString()
      }
      
      Storage.saveTeam(team)
      app.setTeamInfo(team)
      showToast('创建团队成功')
    } else if (currentAction === 'join') {
      // 加入团队
      const team = tempTeamData.team
      if (!team.members) {
        team.members = []
      }
      
      team.members.push(user)
      Storage.updateTeam(team.id, { members: team.members })
      app.setTeamInfo(team)
      showToast('加入团队成功')
    }

    this.setData({
      showNameModal: false,
      userName: '',
      tempTeamData: null
    })
    this.loadData()
  },

  stopPropagation() {
    // 阻止事件冒泡
  }
})
