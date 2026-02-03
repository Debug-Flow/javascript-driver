class HttpTransport {
  constructor(host, port, timeout = 1000, logFailures = false) {
    this.endpoint = `http://${host}:${port}/api/messages`;
    this.timeout = timeout;
    this.logFailures = logFailures;
  }
  
  async send(message) {
    try {
      if (typeof fetch !== 'undefined') {
        await this.sendWithFetch(message);
      } else if (typeof XMLHttpRequest !== 'undefined') {
        await this.sendWithXHR(message);
      } else if (typeof require !== 'undefined') {
        await this.sendWithNode(message);
      }
    } catch (error) {
      if (this.logFailures) {
        console.error('DebugFlow failed to send message:', error.message);
      }
    }
  }
  
  async sendWithFetch(message) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);
    
    try {
      await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(message),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeoutId);
    }
  }
  
  async sendWithXHR(message) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', this.endpoint, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.timeout = this.timeout;
      
      xhr.onload = () => resolve();
      xhr.onerror = () => reject(new Error('Network error'));
      xhr.ontimeout = () => reject(new Error('Timeout'));
      
      xhr.send(JSON.stringify(message));
    });
  }
  
  async sendWithNode(message) {
    const http = require('http');
    const url = new URL(this.endpoint);
    
    return new Promise((resolve, reject) => {
      const req = http.request({
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(JSON.stringify(message))
        },
        timeout: this.timeout
      }, () => {
        resolve();
      });
      
      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Timeout'));
      });
      
      req.write(JSON.stringify(message));
      req.end();
    });
  }
}

export default HttpTransport;
