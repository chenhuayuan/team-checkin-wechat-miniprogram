// 本地存储工具类（模拟数据库）

class Storage {
  // 团队管理
  static saveTeam(team) {
    const teams = this.getTeams();
    teams.push(team);
    wx.setStorageSync('teams', teams);
    return team;
  }

  static getTeams() {
    return wx.getStorageSync('teams') || [];
  }

  static getTeamById(teamId) {
    const teams = this.getTeams();
    return teams.find(t => t.id === teamId);
  }

  static updateTeam(teamId, updatedData) {
    const teams = this.getTeams();
    const index = teams.findIndex(t => t.id === teamId);
    if (index !== -1) {
      teams[index] = { ...teams[index], ...updatedData };
      wx.setStorageSync('teams', teams);
      return teams[index];
    }
    return null;
  }

  // 任务管理
  static saveTask(task) {
    const tasks = this.getTasks();
    tasks.push(task);
    wx.setStorageSync('tasks', tasks);
    return task;
  }

  static getTasks() {
    return wx.getStorageSync('tasks') || [];
  }

  static getTasksByTeamId(teamId) {
    const tasks = this.getTasks();
    return tasks.filter(t => t.teamId === teamId);
  }

  static getTaskById(taskId) {
    const tasks = this.getTasks();
    return tasks.find(t => t.id === taskId);
  }

  static updateTask(taskId, updatedData) {
    const tasks = this.getTasks();
    const index = tasks.findIndex(t => t.id === taskId);
    if (index !== -1) {
      tasks[index] = { ...tasks[index], ...updatedData };
      wx.setStorageSync('tasks', tasks);
      return tasks[index];
    }
    return null;
  }

  // 打卡记录管理
  static saveCheckIn(checkIn) {
    const checkIns = this.getCheckIns();
    checkIns.push(checkIn);
    wx.setStorageSync('checkIns', checkIns);
    return checkIn;
  }

  static getCheckIns() {
    return wx.getStorageSync('checkIns') || [];
  }

  static getCheckInsByTaskId(taskId) {
    const checkIns = this.getCheckIns();
    return checkIns.filter(c => c.taskId === taskId);
  }

  static hasUserCheckedIn(taskId, userId) {
    const checkIns = this.getCheckInsByTaskId(taskId);
    return checkIns.some(c => c.userId === userId);
  }

  // 用户管理
  static saveUser(user) {
    const users = this.getUsers();
    const existingIndex = users.findIndex(u => u.id === user.id);
    if (existingIndex !== -1) {
      users[existingIndex] = { ...users[existingIndex], ...user };
    } else {
      users.push(user);
    }
    wx.setStorageSync('users', users);
    return user;
  }

  static getUsers() {
    return wx.getStorageSync('users') || [];
  }

  static getUserById(userId) {
    const users = this.getUsers();
    return users.find(u => u.id === userId);
  }

  // 清除所有数据（用于测试）
  static clearAll() {
    wx.clearStorageSync();
  }
}

module.exports = Storage;
