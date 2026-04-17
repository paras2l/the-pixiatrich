
import { ConsensusEngine } from './src/brain/swarm/ConsensusEngine';
import { CollectedResult, SwarmSnapshot } from './src/brain/swarm/SwarmProtocol';

async function testTruthTriangulation() {
    console.log('🧪 Starting TITAN Truth Triangulation Test...');
    
    const engine = new ConsensusEngine();

    // Mock Snapshot with conflicting claims
    const snapshot: SwarmSnapshot = {
        swarmId: 'test_swarm',
        goal: 'What is the current price of BTC?',
        results: [
            {
                agentId: 'BullAgent',
                role: 'Analyst',
                content: 'BTC is at $65,000 according to my sources.',
                qualityScore: 0.9,
                confidence: 0.95,
                strengths: ['high quality data'],
                weaknesses: [],
                sources: ['Binance'],
                rawClaims: ['btc_price: 65000'],
                quality: 0.9,
                errors: []
            } as any,
            {
                agentId: 'BearAgent',
                role: 'Analyst',
                content: 'I see BTC at $62,000. It is crashing.',
                qualityScore: 0.85,
                confidence: 0.9,
                strengths: ['real-time monitoring'],
                weaknesses: [],
                sources: ['Kraken'],
                rawClaims: ['btc_price: 62000'],
                quality: 0.85,
                errors: []
            } as any
        ]
    };

    try {
        console.log('\n--- Running Case 1: Conflicting Data ---');
        const winner = engine.decide(snapshot);
        console.log(`\nWinner selected: ${winner.agentId}`);
        // The check occurs inside decide() and prints a warning.
    } catch (err) {
        console.error('Test failed:', err);
    }

    // Case 2: Agreement
    const snapshot2: SwarmSnapshot = {
        swarmId: 'test_swarm_2',
        goal: 'What is the current price of ETH?',
        results: [
            {
                agentId: 'AgentA',
                role: 'Analyst',
                content: 'ETH is at $3,500.',
                qualityScore: 0.9,
                confidence: 0.9,
                strengths: [],
                weaknesses: [],
                sources: ['Source1'],
                rawClaims: ['eth_price: 3500']
            } as any,
            {
                agentId: 'AgentB',
                role: 'Analyst',
                content: 'Confirmed, ETH is $3,500.',
                qualityScore: 0.9,
                confidence: 0.95,
                strengths: [],
                weaknesses: [],
                sources: ['Source2'],
                rawClaims: ['eth_price: 3500']
            } as any
        ]
    };

    console.log('\n--- Running Case 2: Consensus Data ---');
    const winner2 = engine.decide(snapshot2);
    console.log(`\nWinner selected: ${winner2.agentId}`);
}

testTruthTriangulation();
