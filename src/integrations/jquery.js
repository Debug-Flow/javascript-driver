export function installJQueryPlugin(debugFlowClient) {
  if (typeof jQuery === 'undefined' && typeof $ === 'undefined') {
    console.warn('jQuery not found, DebugFlow plugin not installed');
    return;
  }
  
  const jq = typeof jQuery !== 'undefined' ? jQuery : $;
  
  jq.fn.debugFlow = function(message, options = {}) {
    const element = this[0];
    
    if (!element) {
      return this;
    }
    
    debugFlowClient.log({
      message,
      element: {
        tag: element.tagName,
        id: element.id,
        classes: element.className,
        text: jq(element).text().substring(0, 100)
      },
      ...options
    });
    
    return this;
  };
  
  jq.fn.df = jq.fn.debugFlow;
}
