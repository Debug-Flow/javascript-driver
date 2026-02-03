class PayloadBuilder {
  buildOrigin() {
    const stack = new Error().stack;
    if (!stack) {
      return this.getDefaultOrigin();
    }
    
    const lines = stack.split('\n');
    
    const callerLine = lines.find(line => 
      !line.includes('DebugFlowClient') && 
      !line.includes('PayloadBuilder') &&
      !line.includes('Error')
    );
    
    if (!callerLine) {
      return this.getDefaultOrigin();
    }
    
    const chromeMatch = callerLine.match(/at\s+(.+?)\s+\((.+?):(\d+):(\d+)\)/);
    if (chromeMatch) {
      return {
        driver: 'javascript',
        version: '1.0.0',
        file: chromeMatch[2],
        line: parseInt(chromeMatch[3]),
        function: chromeMatch[1],
        class: null
      };
    }
    
    const firefoxMatch = callerLine.match(/(.+?)@(.+?):(\d+):(\d+)/);
    if (firefoxMatch) {
      return {
        driver: 'javascript',
        version: '1.0.0',
        file: firefoxMatch[2],
        line: parseInt(firefoxMatch[3]),
        function: firefoxMatch[1],
        class: null
      };
    }
    
    return this.getDefaultOrigin();
  }
  
  getDefaultOrigin() {
    return {
      driver: 'javascript',
      version: '1.0.0',
      file: 'unknown',
      line: 0,
      function: null,
      class: null
    };
  }
  
  serialize(data, depth = 0, seen = new WeakSet()) {
    if (depth > 10) {
      return '[Max Depth Reached]';
    }
    
    if (data === null) return null;
    if (data === undefined) return undefined;
    
    if (typeof data === 'object') {
      if (seen.has(data)) {
        return '[Circular]';
      }
      seen.add(data);
    }
    
    if (data instanceof Error) {
      return this.serializeError(data);
    }
    
    if (data instanceof Date) {
      return {
        __type: 'date',
        value: data.toISOString()
      };
    }
    
    if (data instanceof Map) {
      return {
        __type: 'map',
        entries: Array.from(data.entries()).map(([k, v]) => [
          this.serialize(k, depth + 1, seen),
          this.serialize(v, depth + 1, seen)
        ])
      };
    }
    
    if (data instanceof Set) {
      return {
        __type: 'set',
        values: Array.from(data.values()).map(v => this.serialize(v, depth + 1, seen))
      };
    }
    
    if (typeof data === 'function') {
      return {
        __type: 'function',
        name: data.name || 'anonymous'
      };
    }
    
    if (Array.isArray(data)) {
      return data.map(item => this.serialize(item, depth + 1, seen));
    }
    
    if (typeof data === 'object') {
      const result = {};
      for (const key in data) {
        if (data.hasOwnProperty(key)) {
          result[key] = this.serialize(data[key], depth + 1, seen);
        }
      }
      return result;
    }
    
    return data;
  }
  
  serializeError(error) {
    return {
      __type: 'error',
      name: error.name,
      message: error.message,
      stack: error.stack
    };
  }
}

export default PayloadBuilder;
