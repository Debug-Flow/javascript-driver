class NetworkInterceptor {
  constructor(debugFlowClient) {
    this.client = debugFlowClient;
    this.requests = [];
  }

  interceptFetch() {
    if (typeof window === 'undefined' || !window.fetch) {
      return this;
    }

    const originalFetch = window.fetch;
    const self = this;

    window.fetch = async function(...args) {
      const [url, options = {}] = args;
      const startTime = performance.now();

      const requestData = {
        url: typeof url === 'string' ? url : url.toString(),
        method: options.method || 'GET',
        headers: options.headers || {},
        body: options.body
      };

      try {
        const response = await originalFetch(...args);
        const duration = performance.now() - startTime;

        const responseData = {
          status: response.status,
          statusText: response.statusText,
          headers: Object.fromEntries(response.headers.entries()),
          ok: response.ok
        };

        self.logRequest(requestData, responseData, duration);

        return response;
      } catch (error) {
        const duration = performance.now() - startTime;
        self.logRequest(requestData, { error: error.message }, duration, true);
        throw error;
      }
    };

    return this;
  }

  interceptXHR() {
    if (typeof window === 'undefined' || !window.XMLHttpRequest) {
      return this;
    }

    const self = this;
    const OriginalXHR = window.XMLHttpRequest;

    window.XMLHttpRequest = function() {
      const xhr = new OriginalXHR();
      const startTime = performance.now();
      let requestData = {};

      const originalOpen = xhr.open;
      xhr.open = function(method, url, ...args) {
        requestData = { method, url };
        return originalOpen.call(this, method, url, ...args);
      };

      const originalSend = xhr.send;
      xhr.send = function(body) {
        requestData.body = body;

        xhr.addEventListener('load', function() {
          const duration = performance.now() - startTime;
          const responseData = {
            status: xhr.status,
            statusText: xhr.statusText,
            headers: xhr.getAllResponseHeaders()
          };
          self.logRequest(requestData, responseData, duration);
        });

        xhr.addEventListener('error', function() {
          const duration = performance.now() - startTime;
          self.logRequest(requestData, { error: 'Network Error' }, duration, true);
        });

        return originalSend.call(this, body);
      };

      return xhr;
    };

    return this;
  }

  interceptAxios(axiosInstance) {
    if (!axiosInstance || !axiosInstance.interceptors) {
      return this;
    }

    const self = this;

    axiosInstance.interceptors.request.use(
      (config) => {
        config.metadata = { startTime: performance.now() };
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    axiosInstance.interceptors.response.use(
      (response) => {
        const duration = performance.now() - response.config.metadata.startTime;

        const requestData = {
          url: response.config.url,
          method: response.config.method,
          headers: response.config.headers,
          data: response.config.data
        };

        const responseData = {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
          data: response.data
        };

        self.logRequest(requestData, responseData, duration);

        return response;
      },
      (error) => {
        const duration = error.config?.metadata 
          ? performance.now() - error.config.metadata.startTime 
          : 0;

        const requestData = {
          url: error.config?.url,
          method: error.config?.method
        };

        self.logRequest(requestData, { error: error.message }, duration, true);

        return Promise.reject(error);
      }
    );

    return this;
  }

  logRequest(requestData, responseData, duration, isError = false) {
    const logData = {
      request: requestData,
      response: responseData,
      duration,
      timestamp: Date.now(),
      isError
    };

    this.requests.push(logData);

    const color = isError ? 'red' : (responseData.status >= 200 && responseData.status < 300) ? 'green' : 'orange';

    this.client.http(requestData, responseData)
      [color]()
      .label(`🌐 ${requestData.method} ${requestData.url}`)
      .tag('network', isError ? 'error' : 'success');
  }

  getRequests() {
    return this.requests;
  }

  clearRequests() {
    this.requests = [];
    return this;
  }

  getStats() {
    const total = this.requests.length;
    const errors = this.requests.filter(r => r.isError).length;
    const avgDuration = total > 0 
      ? this.requests.reduce((sum, r) => sum + r.duration, 0) / total 
      : 0;

    return {
      total,
      errors,
      success: total - errors,
      avgDuration: avgDuration.toFixed(2)
    };
  }
}

export default NetworkInterceptor;
