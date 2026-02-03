class ConsoleCapture {
  constructor(debugFlowClient) {
    this.client = debugFlowClient;
    this.originalConsole = {};
    this.isCapturing = false;
    this.logs = [];
  }

  start() {
    if (this.isCapturing || typeof console === 'undefined') {
      return this;
    }

    const methods = ['log', 'info', 'warn', 'error', 'debug'];

    methods.forEach(method => {
      this.originalConsole[method] = console[method];
      const self = this;

      console[method] = function(...args) {
        self.capture(method, args);
        self.originalConsole[method].apply(console, args);
      };
    });

    this.isCapturing = true;
    return this;
  }

  stop() {
    if (!this.isCapturing) {
      return this;
    }

    Object.keys(this.originalConsole).forEach(method => {
      console[method] = this.originalConsole[method];
    });

    this.isCapturing = false;
    return this;
  }

  capture(level, args) {
    const logData = {
      level,
      message: args.map(arg => {
        if (typeof arg === 'object') {
          try {
            return JSON.stringify(arg);
          } catch (e) {
            return String(arg);
          }
        }
        return String(arg);
      }).join(' '),
      args: args,
      timestamp: Date.now(),
      stack: new Error().stack
    };

    this.logs.push(logData);

    if (this.logs.length > 1000) {
      this.logs.shift();
    }

    const colorMap = {
      log: 'blue',
      info: 'blue',
      warn: 'orange',
      error: 'red',
      debug: 'gray'
    };

    this.client.send('console', logData, {
      label: `💬 Console: ${level.toUpperCase()}`
    })[colorMap[level] || 'blue']();
  }

  getLogs() {
    return this.logs;
  }

  clearLogs() {
    this.logs = [];
    return this;
  }

  getLogsByLevel(level) {
    return this.logs.filter(log => log.level === level);
  }
}

export default ConsoleCapture;
