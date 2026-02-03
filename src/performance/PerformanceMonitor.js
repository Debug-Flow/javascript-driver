class PerformanceMonitor {
  constructor(debugFlowClient) {
    this.client = debugFlowClient;
    this.marks = new Map();
    this.measures = [];
  }

  mark(name) {
    this.marks.set(name, performance.now());
    return this;
  }

  measure(name, startMark, endMark = null) {
    const start = this.marks.get(startMark);
    const end = endMark ? this.marks.get(endMark) : performance.now();

    if (!start) {
      console.warn(`Start mark "${startMark}" not found`);
      return this;
    }

    const duration = end - start;

    const measurement = {
      name,
      startMark,
      endMark,
      duration,
      timestamp: Date.now()
    };

    this.measures.push(measurement);

    this.client.send('performance', measurement, {
      label: `⚡ Performance: ${name}`
    }).orange();

    return measurement;
  }

  clearMarks(name = null) {
    if (name) {
      this.marks.delete(name);
    } else {
      this.marks.clear();
    }
    return this;
  }

  clearMeasures() {
    this.measures = [];
    return this;
  }

  getMarks() {
    return Array.from(this.marks.entries()).map(([name, time]) => ({
      name,
      time
    }));
  }

  getMeasures() {
    return this.measures;
  }

  observeResourceTiming() {
    if (typeof PerformanceObserver === 'undefined') {
      return this;
    }

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        this.client.send('resource', {
          name: entry.name,
          type: entry.initiatorType,
          duration: entry.duration,
          size: entry.transferSize,
          protocol: entry.nextHopProtocol
        }, {
          label: '📦 Resource Loaded'
        }).blue();
      }
    });

    observer.observe({ entryTypes: ['resource'] });

    return this;
  }

  observeLongTasks() {
    if (typeof PerformanceObserver === 'undefined') {
      return this;
    }

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        this.client.send('longtask', {
          duration: entry.duration,
          startTime: entry.startTime,
          attribution: entry.attribution
        }, {
          label: '🐌 Long Task Detected'
        }).red().large();
      }
    });

    try {
      observer.observe({ entryTypes: ['longtask'] });
    } catch (e) {
    }

    return this;
  }

  getNavigationTiming() {
    if (typeof performance === 'undefined' || !performance.getEntriesByType) {
      return null;
    }

    const [navigation] = performance.getEntriesByType('navigation');

    if (!navigation) {
      return null;
    }

    const timing = {
      dns: navigation.domainLookupEnd - navigation.domainLookupStart,
      tcp: navigation.connectEnd - navigation.connectStart,
      request: navigation.responseStart - navigation.requestStart,
      response: navigation.responseEnd - navigation.responseStart,
      domLoading: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
      domComplete: navigation.domComplete - navigation.domContentLoadedEventEnd,
      loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
      total: navigation.loadEventEnd - navigation.fetchStart
    };

    this.client.send('navigation', timing, {
      label: '🚀 Page Navigation Timing'
    }).purple();

    return timing;
  }
}

export default PerformanceMonitor;
