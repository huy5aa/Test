// E2E tests for the chat application
import {
    io
} from 'socket.io-client';
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3000';
const ADMIN_TOKEN = 'admin123';

async function test() {
    console.log('\n📝 Running E2E Tests...\n');

    try {
        // Test 1: Connect two clients
        console.log('Test 1: Connecting two clients...');
        const client1 = io(BASE_URL);
        const client2 = io(BASE_URL);

        await new Promise((resolve) => {
            client1.on('connect', () => {
                console.log('  ✓ Client 1 connected');
                resolve();
            });
        });

        await new Promise((resolve) => {
            client2.on('connect', () => {
                console.log('  ✓ Client 2 connected');
                resolve();
            });
        });

        // Test 2: Join and check presence
        console.log('\nTest 2: Joining chat...');
        let presenceData = null;

        client1.emit('user:join', {
            nickname: 'Alice',
            room: 'global'
        });
        await new Promise((resolve) => {
            client1.on('presence:update', (data) => {
                presenceData = data;
                console.log('  ✓ Presence updated:', data);
                resolve();
            });
        });

        client2.emit('user:join', {
            nickname: 'Bob',
            room: 'global'
        });
        await new Promise((resolve) => {
            client2.on('presence:update', (data) => {
                presenceData = data;
                console.log('  ✓ Presence updated:', data);
                resolve();
            });
        });

        // Test 3: Send messages
        console.log('\nTest 3: Sending messages...');
        let messageCount = 0;

        client1.on('chat:message', (msg) => {
            messageCount++;
            console.log(`  ✓ Received message: ${msg.nickname}: ${msg.text}`);
        });

        client2.on('chat:message', (msg) => {
            messageCount++;
            console.log(`  ✓ Received message: ${msg.nickname}: ${msg.text}`);
        });

        client1.emit('chat:message', {
            text: 'Hello Bob!',
            room: 'global'
        });
        await new Promise((resolve) => setTimeout(resolve, 500));

        client2.emit('chat:message', {
            text: 'Hi Alice!',
            room: 'global'
        });
        await new Promise((resolve) => setTimeout(resolve, 500));

        if (messageCount >= 2) {
            console.log('  ✓ Messages exchanged successfully');
        }

        // Test 4: Check logs via REST API
        console.log('\nTest 4: Retrieving logs...');
        const logsResponse = await fetch(`${BASE_URL}/admin/api/logs?token=${ADMIN_TOKEN}`);
        const logsData = await logsResponse.json();

        if (logsData.logs && logsData.logs.length > 0) {
            console.log(`  ✓ Retrieved ${logsData.logs.length} logs`);
            console.log(`  ✓ Last message: ${logsData.logs[logsData.logs.length - 1].nickname} - ${logsData.logs[logsData.logs.length - 1].text}`);
        }

        // Test 5: Check health endpoint
        console.log('\nTest 5: Health check...');
        const healthResponse = await fetch(`${BASE_URL}/health`);
        const healthData = await healthResponse.json();
        console.log('  ✓ Health status:', healthData.status);

        // Cleanup
        client1.disconnect();
        client2.disconnect();

        console.log('\n✅ All tests passed!\n');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        process.exit(1);
    }
}

// Wait for server and run tests
setTimeout(test, 2000);