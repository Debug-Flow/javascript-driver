import DebugFlowClient from './client/DebugFlowClient.js';
import { installJQueryPlugin } from './integrations/jquery.js';
import PerformanceMonitor from './performance/PerformanceMonitor.js';
import NetworkInterceptor from './network/NetworkInterceptor.js';
import ConsoleCapture from './console/ConsoleCapture.js';

const debugFlow = new DebugFlowClient({
  enabled: true,
  host: 'localhost',
  port: 23518
});

const performance = new PerformanceMonitor(debugFlow);
const network = new NetworkInterceptor(debugFlow);
const consoleCapture = new ConsoleCapture(debugFlow);

if (typeof window !== 'undefined') {
  window.debugFlow = debugFlow;
  window.df = debugFlow;
  
  debugFlow.performance = performance;
  debugFlow.network = network;
  debugFlow.console = consoleCapture;
  
  if (typeof jQuery !== 'undefined' || typeof $ !== 'undefined') {
    installJQueryPlugin(debugFlow);
  }
}

export { 
  DebugFlowClient, 
  installJQueryPlugin,
  PerformanceMonitor,
  NetworkInterceptor,
  ConsoleCapture
};

export default debugFlow;
