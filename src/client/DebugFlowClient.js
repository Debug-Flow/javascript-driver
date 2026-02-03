import { v4 as uuidv4 } from 'uuid';
import PayloadBuilder from '../payload/PayloadBuilder.js';
import HttpTransport from '../transport/HttpTransport.js';

class DebugFlowClient {
  constructor(config = {}) {
    this.enabled = config.enabled !== undefined ? config.enabled : true;
    this.payloadBuilder = new PayloadBuilder();
    this.transport = new HttpTransport(
      config.host || 'localhost',
      config.port || 23518,
      config.timeout || 1000,
      config.logFailures || false
    );
    this.meta = {};
    this.tags = [];
  }
  
  send(type, content, meta = {}) {
    if (!this.enabled) {
      return this;
    }
    
    const message = {
      uuid: uuidv4(),
      timestamp: Date.now() / 1000,
      type,
      origin: this.payloadBuilder.buildOrigin(),
      payload: {
        content: this.payloadBuilder.serialize(content),
        meta: { ...this.meta, ...meta }
      },
      tags: this.tags,
      session: this.getSessionId()
    };
    
    this.transport.send(message);
    
    this.meta = {};
    this.tags = [];
    
    return this;
  }
  
  log(content) {
    return this.send('log', content);
  }
  
  dump(content) {
    return this.send('dump', content);
  }
  
  query(sql, bindings = [], time = null) {
    return this.send('query', {
      sql,
      bindings,
      time
    });
  }
  
  exception(error) {
    return this.send('exception', {
      message: error.message,
      name: error.name,
      stack: error.stack
    });
  }
  
  async measure(name, callback) {
    const start = performance.now();
    const memoryStart = this.getMemoryUsage();
    
    const result = await callback();
    
    const duration = performance.now() - start;
    const memory = this.getMemoryUsage();
    
    this.send('measure', {
      name,
      duration,
      memory
    });
    
    return result;
  }
  
  http(request, response) {
    return this.send('http', {
      request,
      response
    });
  }
  
  event(name, payload) {
    return this.send('event', {
      name,
      data: payload
    });
  }
  
  label(label) {
    this.meta.label = label;
    return this;
  }
  
  color(color) {
    this.meta.color = color;
    return this;
  }
  
  red() { return this.color('red'); }
  green() { return this.color('green'); }
  blue() { return this.color('blue'); }
  orange() { return this.color('orange'); }
  yellow() { return this.color('yellow'); }
  purple() { return this.color('purple'); }
  gray() { return this.color('gray'); }
  pink() { return this.color('pink'); }
  
  large() {
    this.meta.size = 'large';
    return this;
  }
  
  small() {
    this.meta.size = 'small';
    return this;
  }
  
  tag(...tags) {
    this.tags.push(...tags);
    return this;
  }
  
  getSessionId() {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      let sessionId = sessionStorage.getItem('debugflow_session');
      if (!sessionId) {
        sessionId = uuidv4();
        sessionStorage.setItem('debugflow_session', sessionId);
      }
      return sessionId;
    }
    
    if (typeof process !== 'undefined') {
      return process.env.DEBUGFLOW_SESSION || 'node-session';
    }
    
    return null;
  }
  
  getMemoryUsage() {
    if (typeof process !== 'undefined' && process.memoryUsage) {
      return process.memoryUsage().heapUsed;
    }
    
    if (typeof performance !== 'undefined' && performance.memory) {
      return performance.memory.usedJSHeapSize;
    }
    
    return null;
  }
}

export default DebugFlowClient;
