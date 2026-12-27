const ZMemory = {
  KEY: 'z_ai_history_v1',

  getHistory() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY)) || [];
    } catch {
      return [];
    }
  },

  saveMessage(role, text) {
    const history = this.getHistory();
    history.push({ role, text });
    if (history.length > 12) history.shift();
    localStorage.setItem(this.KEY, JSON.stringify(history));
  },

  clear() {
    localStorage.removeItem(this.KEY);
  }
};
