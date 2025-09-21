// Load testing utilities for DealHaven Suite

export interface LoadTestConfig {
  baseURL: string;
  concurrent: number;
  duration: number; // in milliseconds
  rampUp?: number; // in milliseconds
  headers?: Record<string, string>;
  auth?: {
    token: string;
    type: 'bearer' | 'basic';
  };
}

export interface LoadTestEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  body?: any;
  headers?: Record<string, string>;
  weight?: number; // Higher weight = more frequent calls
  validate?: (response: Response) => boolean;
}

export interface LoadTestResult {
  endpoint: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
  requestsPerSecond: number;
  errorRate: number;
  errors: Array<{
    status: number;
    message: string;
    count: number;
  }>;
}

export interface LoadTestSuite {
  totalRequests: number;
  totalDuration: number;
  averageResponseTime: number;
  requestsPerSecond: number;
  successRate: number;
  results: LoadTestResult[];
  startTime: Date;
  endTime: Date;
}

export class LoadTester {
  private config: LoadTestConfig;
  private running = false;
  private results: Map<string, number[]> = new Map();
  private errors: Map<string, Array<{ status: number; message: string }>> = new Map();
  private requestCounts: Map<string, number> = new Map();
  private successCounts: Map<string, number> = new Map();

  constructor(config: LoadTestConfig) {
    this.config = config;
  }

  async runTest(endpoints: LoadTestEndpoint[]): Promise<LoadTestSuite> {
    console.log('Starting load test...');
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

    // Wait for test duration
    await new Promise(resolve => setTimeout(resolve, this.config.duration));
    this.running = false;

    // Wait for all workers to complete
    await Promise.all(workers);

    const endTime = new Date();
    console.log('Load test completed');

    return this.generateReport(endpoints, startTime, endTime);
  }

  private createWeightedEndpointPool(endpoints: LoadTestEndpoint[]): LoadTestEndpoint[] {
    const pool: LoadTestEndpoint[] = [];
    
    endpoints.forEach(endpoint => {
      const weight = endpoint.weight || 1;
      for (let i = 0; i < weight; i++) {
        pool.push(endpoint);
      }
    });

    return pool;
  }

  private async runWorker(
    workerId: number,
    endpointPool: LoadTestEndpoint[],
    startTime: Date
  ): Promise<void> {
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
        this.results.get(key)?.push(responseTime);
        this.requestCounts.set(key, (this.requestCounts.get(key) || 0) + 1);

        // Validate response
        const isValid = endpoint.validate ? endpoint.validate(response) : response.ok;
        
        if (isValid) {
          this.successCounts.set(key, (this.successCounts.get(key) || 0) + 1);
        } else {
          this.recordError(key, response.status, `Validation failed`);
        }

      } catch (error) {
        this.recordError(key, 0, error instanceof Error ? error.message : String(error));
        this.requestCounts.set(key, (this.requestCounts.get(key) || 0) + 1);
      }

      // Small delay to prevent overwhelming
      await new Promise(resolve => setTimeout(resolve, 1));
    }
  }

  private async makeRequest(endpoint: LoadTestEndpoint): Promise<Response> {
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

    const options: RequestInit = {
      method: endpoint.method,
      headers,
      body: endpoint.body ? JSON.stringify(endpoint.body) : undefined
    };

    return fetch(url, options);
  }

  private recordError(endpoint: string, status: number, message: string) {
    const errors = this.errors.get(endpoint) || [];
    const existingError = errors.find(e => e.status === status && e.message === message);
    
    if (existingError) {
      existingError.count = (existingError.count || 0) + 1;
    } else {
      errors.push({ status, message, count: 1 });
    }
    
    this.errors.set(endpoint, errors);
  }

  private generateReport(
    endpoints: LoadTestEndpoint[],
    startTime: Date,
    endTime: Date
  ): LoadTestSuite {
    const duration = endTime.getTime() - startTime.getTime();
    const results: LoadTestResult[] = [];
    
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
      
      const result: LoadTestResult = {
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

  stop() {
    this.running = false;
  }
}

// Predefined test configurations for DealHaven Suite
export const dealHavenLoadTests = {
  // Basic smoke test
  smoke: {
    config: {
      concurrent: 5,
      duration: 30000, // 30 seconds
      rampUp: 5000 // 5 seconds
    },
    endpoints: [
      { method: 'GET' as const, path: '/api/health', weight: 1 },
      { method: 'GET' as const, path: '/api/auth/me', weight: 2 },
      { method: 'GET' as const, path: '/api/dashboard/summary', weight: 3 }
    ]
  },

  // API endpoints test
  api: {
    config: {
      concurrent: 20,
      duration: 120000, // 2 minutes
      rampUp: 10000 // 10 seconds
    },
    endpoints: [
      // Leads endpoints
      { method: 'GET' as const, path: '/api/leads', weight: 5 },
      { method: 'GET' as const, path: '/api/leads/123', weight: 3 },
      { 
        method: 'POST' as const, 
        path: '/api/leads', 
        body: { 
          name: 'Test Lead', 
          email: 'test@example.com', 
          phone: '555-1234' 
        }, 
        weight: 2 
      },
      
      // Properties endpoints
      { method: 'GET' as const, path: '/api/properties', weight: 4 },
      { method: 'GET' as const, path: '/api/properties/456', weight: 2 },
      
      // Deals endpoints
      { method: 'GET' as const, path: '/api/deals', weight: 4 },
      { method: 'GET' as const, path: '/api/deals/789', weight: 2 },
      
      // Clients endpoints
      { method: 'GET' as const, path: '/api/clients', weight: 3 },
      
      // Dashboard and reports
      { method: 'GET' as const, path: '/api/dashboard/summary', weight: 2 },
      { method: 'GET' as const, path: '/api/reports/sales', weight: 1 },
      
      // Notifications
      { method: 'GET' as const, path: '/api/notifications', weight: 2 }
    ]
  },

  // Stress test
  stress: {
    config: {
      concurrent: 100,
      duration: 300000, // 5 minutes
      rampUp: 30000 // 30 seconds
    },
    endpoints: [
      { method: 'GET' as const, path: '/api/leads', weight: 10 },
      { method: 'GET' as const, path: '/api/properties', weight: 8 },
      { method: 'GET' as const, path: '/api/deals', weight: 6 },
      { method: 'GET' as const, path: '/api/clients', weight: 4 },
      { method: 'GET' as const, path: '/api/dashboard/summary', weight: 3 },
      { 
        method: 'POST' as const, 
        path: '/api/search', 
        body: { query: 'test', type: 'leads' },
        weight: 2 
      }
    ]
  }
};

// Utility functions
export function generateLoadTestReport(suite: LoadTestSuite): string {
  const { results, totalRequests, totalDuration, averageResponseTime, requestsPerSecond, successRate } = suite;
  
  let report = `
Load Test Report
================
Total Requests: ${totalRequests}
Duration: ${(totalDuration / 1000).toFixed(2)}s
Average Response Time: ${averageResponseTime.toFixed(2)}ms
Requests/Second: ${requestsPerSecond.toFixed(2)}
Success Rate: ${successRate.toFixed(2)}%

Endpoint Details:
`;

  results.forEach(result => {
    report += `
${result.endpoint}
  Requests: ${result.totalRequests}
  Success: ${result.successfulRequests} (${(100 - result.errorRate).toFixed(2)}%)
  Avg Response: ${result.averageResponseTime.toFixed(2)}ms
  P95: ${result.p95ResponseTime.toFixed(2)}ms
  P99: ${result.p99ResponseTime.toFixed(2)}ms
  RPS: ${result.requestsPerSecond.toFixed(2)}
`;

    if (result.errors.length > 0) {
      report += `  Errors:\n`;
      result.errors.forEach(error => {
        report += `    ${error.status}: ${error.message} (${error.count} times)\n`;
      });
    }
  });

  return report;
}

export async function runDealHavenLoadTest(
  testName: keyof typeof dealHavenLoadTests,
  baseURL: string,
  auth?: { token: string; type: 'bearer' | 'basic' }
): Promise<LoadTestSuite> {
  const test = dealHavenLoadTests[testName];
  const config: LoadTestConfig = {
    baseURL,
    ...test.config,
    auth
  };
  
  const tester = new LoadTester(config);
  return tester.runTest(test.endpoints);
}
