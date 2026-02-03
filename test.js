import debugFlow from './src/index.js';

console.log('Testing DebugFlow JavaScript Driver (Node.js)');
console.log('Make sure DebugFlow desktop app is running on port 23518!\n');

debugFlow.log('Hello from Node.js!').green().label('Node Test');

debugFlow.dump({
    message: 'Test data from Node',
    timestamp: new Date(),
    process: {
        pid: process.pid,
        version: process.version,
        platform: process.platform
    }
}).purple().label('Node Process Info').tag('node', 'test');

const testException = () => {
    try {
        throw new Error('Test error from Node.js');
    } catch (e) {
        debugFlow.exception(e).red().label('Node Exception');
    }
};

testException();

const testMeasure = async () => {
    const result = await debugFlow.measure('async-operation', async () => {
        await new Promise(resolve => setTimeout(resolve, 500));
        return 'Operation completed';
    });
    
    debugFlow.log(`Measure result: ${result}`).blue();
};

testMeasure();

const testComplexData = () => {
    const map = new Map();
    map.set('database', 'postgresql');
    map.set('port', 5432);

    const set = new Set(['user', 'admin', 'guest']);

    debugFlow.dump({
        map,
        set,
        buffer: Buffer.from('test'),
        date: new Date(),
        nested: {
            deeply: {
                nested: {
                    value: 'deep value'
                }
            }
        }
    }).orange().large().label('Node Complex Types');
};

testComplexData();

debugFlow.log('All tests completed!').green().tag('complete');

console.log('\nCheck DebugFlow desktop app to see the results!');
