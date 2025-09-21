#!/usr/bin/env node

const { performance } = require('perf_hooks');
const fs = require('fs');
const path = require('path');

// Load testing implementation (converted from TypeScript for Node.js)
class LoadTester {
  constructor(config) {
    this.config = config;
    this.running = false;
    this.results = new Map();
    this.errors = new Map();
    this.requestCounts = new Map();
    this.successCounts = new Map();
  }

  async runTest(endpoints) {
    console.log('🚀 Starting load test...');
    this.running = true;
    const startTime = new Date();
    
    // Reset metrics
    this.results.clear();
    this.errors.clear();
    this.requestCounts.clear();
    this.successCounts.clear();

    // Initialize metrics for each endpoint
    endpoints.forEach(endpoint => {
      const key = `${endpoint.method} ${endpoint.path}`;
      this.results.set(key, []);
      this.errors.set(key, []);
      this.requestCounts.set(key, 0);
      this.successCounts.set(key, 0);
    });

    // Create weighted endpoint pool
    const endpointPool = this.createWeightedEndpointPool(endpoints);

    // Start test workers
    const workers = Array.from({ length: this.config.concurrent }, (_, i) =>
      this.runWorker(i, endpointPool, startTime)
    );

    // Progress reporting
    const progressInterval = setInterval(() => {
      if (!this.running) {
        clearInterval(progressInterval);
        return;
      }
      
      const totalRequests = Array.from(this.requestCounts.values()).reduce((a, b) => a + b, 0);
      const elapsed = (Date.now() - startTime.getTime()) / 1000;
      const rps = totalRequests / elapsed;
      
      process.stdout.write(`\r📊 Requests: ${totalRequests} | RPS: ${rps.toFixed(2)} | Elapsed: ${elapsed.toFixed(1)}s`);
    }, 1000);

    // Wait for test duration
    await new Promise(resolve => setTimeout(resolve, this.config.duration));
    this.running = false;

    // Wait for all workers to complete
    await Promise.all(workers);

    clearInterval(progressInterval);
    console.log('\n✅ Load test completed');

    const endTime = new Date();
    return this.generateReport(endpoints, startTime, endTime);
  }

  createWeightedEndpointPool(endpoints) {
    const pool = [];
    
    endpoints.forEach(endpoint => {
      const weight = endpoint.weight || 1;
      for (let i = 0; i < weight; i++) {
        pool.push(endpoint);
      }
    });

    return pool;
  }

  async runWorker(workerId, endpointPool, startTime) {
    const rampUpDelay = this.config.rampUp 
      ? (workerId * this.config.rampUp) / this.config.concurrent
      : 0;

    // Ramp up delay
    if (rampUpDelay > 0) {
      await new Promise(resolve => setTimeout(resolve, rampUpDelay));
    }

    while (this.running) {
      // Random endpoint selection
      const endpoint = endpointPool[Math.floor(Math.random() * endpointPool.length)];
      const key = `${endpoint.method} ${endpoint.path}`;

      try {
        const requestStart = performance.now();
        const response = await this.makeRequest(endpoint);
        const requestEnd = performance.now();
        const responseTime = requestEnd - requestStart;

        // Record metrics
        this.results.get(key).push(responseTime);
        this.requestCounts.set(key, (this.requestCounts.get(key) || 0) + 1);

        // Validate response
        const isValid = endpoint.validate ? endpoint.validate(response) : response.ok;
        
        if (isValid) {
          this.successCounts.set(key, (this.successCounts.get(key) || 0) + 1);
        } else {
          this.recordError(key, response.status, `Status: ${response.status}`);
        }

      } catch (error) {
        this.recordError(key, 0, error.message);
        this.requestCounts.set(key, (this.requestCounts.get(key) || 0) + 1);
      }

      // Small delay to prevent overwhelming
      await new Promise(resolve => setTimeout(resolve, 1));
    }
  }

  async makeRequest(endpoint) {
    const url = `${this.config.baseURL}${endpoint.path}`;
    const headers = {
      'Content-Type': 'application/json',
      ...this.config.headers,
      ...endpoint.headers
    };

    // Add authentication
    if (this.config.auth) {
      if (this.config.auth.type === 'bearer') {
        headers.Authorization = `Bearer ${this.config.auth.token}`;
      } else if (this.config.auth.type === 'basic') {
        headers.Authorization = `Basic ${this.config.auth.token}`;
      }
    }

    const options = {
      method: endpoint.method,
      headers,
      body: endpoint.body ? JSON.stringify(endpoint.body) : undefined
    };

    const fetch = (await import('node-fetch')).default;
    return fetch(url, options);
  }

  recordError(endpoint, status, message) {
    const errors = this.errors.get(endpoint) || [];
    const existingError = errors.find(e => e.status === status && e.message === message);
    
    if (existingError) {
      existingError.count = (existingError.count || 0) + 1;
    } else {
      errors.push({ status, message, count: 1 });
    }
    
    this.errors.set(endpoint, errors);
  }

  generateReport(endpoints, startTime, endTime) {
    const duration = endTime.getTime() - startTime.getTime();
    const results = [];
    
    let totalRequests = 0;
    let totalResponseTime = 0;
    let totalSuccesses = 0;

    endpoints.forEach(endpoint => {
      const key = `${endpoint.method} ${endpoint.path}`;
      const responseTimes = this.results.get(key) || [];
      const errors = this.errors.get(key) || [];
      const requests = this.requestCounts.get(key) || 0;
      const successes = this.successCounts.get(key) || 0;

      if (requests === 0) return;

      responseTimes.sort((a, b) => a - b);
      const sum = responseTimes.reduce((acc, time) => acc + time, 0);
      
      const result = {
        endpoint: key,
        totalRequests: requests,
        successfulRequests: successes,
        failedRequests: requests - successes,
        averageResponseTime: sum / responseTimes.length || 0,
        minResponseTime: responseTimes[0] || 0,
        maxResponseTime: responseTimes[responseTimes.length - 1] || 0,
        p95ResponseTime: responseTimes[Math.floor(responseTimes.length * 0.95)] || 0,
        p99ResponseTime: responseTimes[Math.floor(responseTimes.length * 0.99)] || 0,
        requestsPerSecond: (requests / duration) * 1000,
        errorRate: ((requests - successes) / requests) * 100,
        errors: errors.map(e => ({ ...e, count: e.count || 0 }))
      };

      results.push(result);
      totalRequests += requests;
      totalResponseTime += sum;
      totalSuccesses += successes;
    });

    return {
      totalRequests,
      totalDuration: duration,
      averageResponseTime: totalRequests > 0 ? totalResponseTime / totalRequests : 0,
      requestsPerSecond: (totalRequests / duration) * 1000,
      successRate: totalRequests > 0 ? (totalSuccesses / totalRequests) * 100 : 0,
      results,
      startTime,
      endTime
    };
  }
}

// Predefined test configurations
const dealHavenLoadTests = {
  smoke: {
    config: {
      concurrent: 5,
      duration: 30000, // 30 seconds
      rampUp: 5000 // 5 seconds
    },
    endpoints: [
      { method: 'GET', path: '/api/health', weight: 1 },
      { method: 'GET', path: '/api/auth/me', weight: 2 },
      { method: 'GET', path: '/api/dashboard/summary', weight: 3 }
    ]
  },

  api: {
    config: {
      concurrent: 20,
      duration: 120000, // 2 minutes
      rampUp: 10000 // 10 seconds
    },
    endpoints: [
      { method: 'GET', path: '/api/leads', weight: 5 },
      { method: 'GET', path: '/api/leads/123', weight: 3 },
      { 
        method: 'POST', 
        path: '/api/leads', 
        body: { 
          name: 'Load Test Lead', 
          email: 'loadtest@example.com', 
          phone: '555-0000' 
        }, 
        weight: 2 
      },
      { method: 'GET', path: '/api/properties', weight: 4 },
      { method: 'GET', path: '/api/properties/456', weight: 2 },
      { method: 'GET', path: '/api/deals', weight: 4 },
      { method: 'GET', path: '/api/deals/789', weight: 2 },
      { method: 'GET', path: '/api/clients', weight: 3 },
      { method: 'GET', path: '/api/dashboard/summary', weight: 2 },
      { method: 'GET', path: '/api/reports/sales', weight: 1 },
      { method: 'GET', path: '/api/notifications', weight: 2 }
    ]
  },

  stress: {
    config: {
      concurrent: 100,
      duration: 300000, // 5 minutes
      rampUp: 30000 // 30 seconds
    },
    endpoints: [
      { method: 'GET', path: '/api/leads', weight: 10 },
      { method: 'GET', path: '/api/properties', weight: 8 },
      { method: 'GET', path: '/api/deals', weight: 6 },
      { method: 'GET', path: '/api/clients', weight: 4 },
      { method: 'GET', path: '/api/dashboard/summary', weight: 3 },
      { 
        method: 'POST', 
        path: '/api/search', 
        body: { query: 'test', type: 'leads' },
        weight: 2 
      }
    ]
  }
};

function generateReport(suite) {
  const { results, totalRequests, totalDuration, averageResponseTime, requestsPerSecond, successRate } = suite;
  
  let report = `
===========================================
🏠 DealHaven Suite Load Test Report
===========================================
📊 Summary:
  Total Requests: ${totalRequests.toLocaleString()}
  Duration: ${(totalDuration / 1000).toFixed(2)}s
  Average Response Time: ${averageResponseTime.toFixed(2)}ms
  Requests/Second: ${requestsPerSecond.toFixed(2)}
  Success Rate: ${successRate.toFixed(2)}%

📈 Endpoint Details:
`;

  results.forEach(result => {
    const statusIcon = result.errorRate < 1 ? '✅' : result.errorRate < 5 ? '⚠️' : '❌';
    
    report += `
${statusIcon} ${result.endpoint}
  📋 Requests: ${result.totalRequests.toLocaleString()}
  ✅ Success: ${result.successfulRequests.toLocaleString()} (${(100 - result.errorRate).toFixed(2)}%)
  ⏱️  Avg Response: ${result.averageResponseTime.toFixed(2)}ms
  🚀 P95: ${result.p95ResponseTime.toFixed(2)}ms
  🏃 P99: ${result.p99ResponseTime.toFixed(2)}ms
  📊 RPS: ${result.requestsPerSecond.toFixed(2)}
`;

    if (result.errors.length > 0) {
      report += `  ❌ Errors:\n`;
      result.errors.forEach(error => {
        report += `    - ${error.status || 'Network'}: ${error.message} (${error.count} times)\n`;
      });
    }
  });

  report += `
===========================================
Report generated at: ${new Date().toISOString()}
===========================================
`;

  return report;
}

async function runLoadTest() {
  const args = process.argv.slice(2);
  const testName = args[0] || 'smoke';
  const baseURL = args[1] || 'http://localhost:8080';
  const authToken = args[2];
  const outputFile = args[3];

  console.log(`🏠 DealHaven Suite Load Tester`);
  console.log(`Test: ${testName}`);
  console.log(`Target: ${baseURL}`);
  console.log(`Auth: ${authToken ? '✅ Provided' : '❌ None'}`);
  console.log('');

  if (!dealHavenLoadTests[testName]) {
    console.error(`❌ Unknown test: ${testName}`);
    console.log(`Available tests: ${Object.keys(dealHavenLoadTests).join(', ')}`);
    process.exit(1);
  }

  const test = dealHavenLoadTests[testName];
  const config = {
    baseURL,
    ...test.config,
    auth: authToken ? { token: authToken, type: 'bearer' } : undefined
  };

  try {
    const tester = new LoadTester(config);
    const suite = await tester.runTest(test.endpoints);
    const report = generateReport(suite);

    console.log(report);

    if (outputFile) {
      const reportData = {
        ...suite,
        report,
        config,
        timestamp: new Date().toISOString()
      };
      
      fs.writeFileSync(outputFile, JSON.stringify(reportData, null, 2));
      console.log(`📄 Report saved to: ${outputFile}`);
    }

    // Exit with error code if high error rate
    if (suite.successRate < 95) {
      console.log('⚠️  High error rate detected!');
      process.exit(1);
    }

  } catch (error) {
    console.error('❌ Load test failed:', error.message);
    process.exit(1);
  }
}

// CLI usage help
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
🏠 DealHaven Suite Load Tester

Usage: node load-test.js [test] [baseURL] [authToken] [outputFile]

Parameters:
  test       Test type (smoke, api, stress) - default: smoke
  baseURL    Target URL - default: http://localhost:8080
  authToken  Bearer token for authentication - optional
  outputFile JSON output file path - optional

Examples:
  node load-test.js smoke
  node load-test.js api http://localhost:3000
  node load-test.js stress http://api.example.com abc123 report.json

Available tests:
  smoke  - Light test (5 concurrent, 30s)
  api    - Standard test (20 concurrent, 2min)
  stress - Heavy test (100 concurrent, 5min)
`);
  process.exit(0);
}

// Run the test
runLoadTest().catch(console.error);