// Interactive guided demo system for Phase 10

import { useState } from 'react';

export interface DemoStep {
  id: string;
  title: string;
  description: string;
  content: string;
  targetElement?: string;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  action?: 'click' | 'hover' | 'type' | 'scroll' | 'wait';
  actionData?: any;
  duration?: number;
  skippable?: boolean;
  completionCriteria?: 'manual' | 'auto' | 'interaction';
}

export interface DemoFlow {
  id: string;
  name: string;
  description: string;
  category: 'overview' | 'crm' | 'deals' | 'properties' | 'analytics';
  duration: number; // in minutes
  steps: DemoStep[];
  prerequisites?: string[];
  featured: boolean;
}

export interface DemoProgress {
  flowId: string;
  currentStep: number;
  completed: boolean;
  startedAt: Date;
  completedAt?: Date;
  totalSteps: number;
}

export interface DemoStats {
  totalViews: number;
  completionRate: number;
  averageDuration: number;
  popularFlows: { flowId: string; name: string; views: number }[];
}

// Demo flow manager
export class DemoManager {
  private flows: Map<string, DemoFlow> = new Map();
  private currentProgress: DemoProgress | null = null;
  private listeners: ((progress: DemoProgress | null) => void)[] = [];

  constructor() {
    this.initializeDefaultFlows();
  }

  // Get all available demo flows
  getDemoFlows(): DemoFlow[] {
    return Array.from(this.flows.values());
  }

  // Get demo flows by category
  getDemoFlowsByCategory(category: string): DemoFlow[] {
    return Array.from(this.flows.values()).filter(flow => flow.category === category);
  }

  // Get featured demo flows
  getFeaturedFlows(): DemoFlow[] {
    return Array.from(this.flows.values()).filter(flow => flow.featured);
  }

  // Get specific demo flow
  getDemoFlow(flowId: string): DemoFlow | null {
    return this.flows.get(flowId) || null;
  }

  // Start a demo flow
  startDemo(flowId: string): DemoProgress | null {
    const flow = this.flows.get(flowId);
    if (!flow) {
      console.error(`Demo flow ${flowId} not found`);
      return null;
    }

    this.currentProgress = {
      flowId,
      currentStep: 0,
      completed: false,
      startedAt: new Date(),
      totalSteps: flow.steps.length,
    };

    this.notifyListeners();
    this.recordDemoStart(flowId);
    return this.currentProgress;
  }

  // Go to next step
  nextStep(): boolean {
    if (!this.currentProgress) return false;

    const flow = this.flows.get(this.currentProgress.flowId);
    if (!flow) return false;

    if (this.currentProgress.currentStep < flow.steps.length - 1) {
      this.currentProgress.currentStep++;
      this.notifyListeners();
      return true;
    } else {
      // Complete the demo
      this.completeDemo();
      return false;
    }
  }

  // Go to previous step
  previousStep(): boolean {
    if (!this.currentProgress) return false;

    if (this.currentProgress.currentStep > 0) {
      this.currentProgress.currentStep--;
      this.notifyListeners();
      return true;
    }
    return false;
  }

  // Skip to specific step
  goToStep(stepIndex: number): boolean {
    if (!this.currentProgress) return false;

    const flow = this.flows.get(this.currentProgress.flowId);
    if (!flow || stepIndex < 0 || stepIndex >= flow.steps.length) return false;

    this.currentProgress.currentStep = stepIndex;
    this.notifyListeners();
    return true;
  }

  // Complete current demo
  completeDemo(): void {
    if (!this.currentProgress) return;

    this.currentProgress.completed = true;
    this.currentProgress.completedAt = new Date();
    this.recordDemoCompletion(this.currentProgress.flowId);
    this.notifyListeners();
  }

  // Stop current demo
  stopDemo(): void {
    if (this.currentProgress) {
      this.recordDemoStop(this.currentProgress.flowId, this.currentProgress.currentStep);
    }
    this.currentProgress = null;
    this.notifyListeners();
  }

  // Get current progress
  getCurrentProgress(): DemoProgress | null {
    return this.currentProgress;
  }

  // Get current step
  getCurrentStep(): DemoStep | null {
    if (!this.currentProgress) return null;

    const flow = this.flows.get(this.currentProgress.flowId);
    if (!flow) return null;

    return flow.steps[this.currentProgress.currentStep] || null;
  }

  // Subscribe to progress changes
  subscribe(listener: (progress: DemoProgress | null) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Private methods
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.currentProgress));
  }

  private recordDemoStart(flowId: string): void {
    // Record demo analytics
    const stats = this.getDemoStats();
    localStorage.setItem('demo_stats', JSON.stringify({
      ...stats,
      totalViews: stats.totalViews + 1,
    }));
  }

  private recordDemoCompletion(flowId: string): void {
    // Record completion for analytics
    console.log(`Demo ${flowId} completed`);
  }

  private recordDemoStop(flowId: string, step: number): void {
    // Record partial completion
    console.log(`Demo ${flowId} stopped at step ${step}`);
  }

  private getDemoStats(): DemoStats {
    const stored = localStorage.getItem('demo_stats');
    return stored ? JSON.parse(stored) : {
      totalViews: 0,
      completionRate: 0,
      averageDuration: 0,
      popularFlows: [],
    };
  }

  private initializeDefaultFlows(): void {
    // CRM Overview Demo
    this.flows.set('crm-overview', {
      id: 'crm-overview',
      name: 'CRM Overview',
      description: 'Get a comprehensive overview of DealHaven Suite\'s CRM capabilities',
      category: 'overview',
      duration: 5,
      featured: true,
      steps: [
        {
          id: 'welcome',
          title: 'Welcome to DealHaven Suite',
          description: 'Let\'s explore the most comprehensive real estate CRM',
          content: 'Welcome! This interactive demo will show you how DealHaven Suite can transform your real estate business. We\'ll cover lead management, deal tracking, property listings, and powerful analytics.',
          position: 'center',
          completionCriteria: 'manual',
          skippable: false,
        },
        {
          id: 'dashboard',
          title: 'Your Command Center',
          description: 'See your business at a glance',
          content: 'This is your dashboard - your command center for all real estate activities. Here you can see active deals, upcoming appointments, recent leads, and key performance metrics.',
          targetElement: '#dashboard-overview',
          position: 'right',
          completionCriteria: 'manual',
        },
        {
          id: 'leads',
          title: 'Lead Management',
          description: 'Capture and nurture every opportunity',
          content: 'Our intelligent lead management system captures leads from multiple sources, scores them automatically, and helps you prioritize follow-ups. Never miss another opportunity.',
          targetElement: '#leads-section',
          position: 'bottom',
          action: 'click',
          completionCriteria: 'interaction',
        },
        {
          id: 'deals-pipeline',
          title: 'Visual Deal Pipeline',
          description: 'Track every deal from lead to close',
          content: 'The visual pipeline shows all your deals at different stages. Drag and drop to update deal status, set reminders, and collaborate with your team.',
          targetElement: '#deals-pipeline',
          position: 'top',
          action: 'hover',
          completionCriteria: 'auto',
          duration: 3000,
        },
        {
          id: 'analytics',
          title: 'Powerful Analytics',
          description: 'Make data-driven decisions',
          content: 'Get insights into your performance with detailed analytics. Track conversion rates, revenue trends, and identify your best lead sources.',
          targetElement: '#analytics-widgets',
          position: 'left',
          completionCriteria: 'manual',
        },
      ],
    });

    // Deal Management Demo
    this.flows.set('deal-management', {
      id: 'deal-management',
      name: 'Deal Management Deep Dive',
      description: 'Master the art of deal tracking and management',
      category: 'deals',
      duration: 7,
      featured: true,
      steps: [
        {
          id: 'deals-intro',
          title: 'Deal Management Mastery',
          description: 'Learn to track and close more deals',
          content: 'Effective deal management is crucial for real estate success. Let\'s explore how DealHaven Suite helps you track, manage, and close more deals.',
          position: 'center',
          completionCriteria: 'manual',
        },
        {
          id: 'create-deal',
          title: 'Creating a New Deal',
          description: 'Start tracking a new opportunity',
          content: 'Creating a deal is simple. Click the "New Deal" button, and we\'ll guide you through capturing all the essential information.',
          targetElement: '#new-deal-button',
          position: 'bottom',
          action: 'click',
          completionCriteria: 'interaction',
        },
        {
          id: 'deal-stages',
          title: 'Deal Stages & Pipeline',
          description: 'Understand your deal progression',
          content: 'Deals move through stages: Lead → Qualified → Proposal → Negotiation → Closed. Each stage has specific actions and milestones.',
          targetElement: '#pipeline-stages',
          position: 'top',
          completionCriteria: 'manual',
        },
        {
          id: 'deal-details',
          title: 'Comprehensive Deal Information',
          description: 'All deal details in one place',
          content: 'Each deal contains property details, client information, documents, communication history, and financial projections.',
          targetElement: '#deal-drawer',
          position: 'left',
          completionCriteria: 'manual',
        },
        {
          id: 'collaboration',
          title: 'Team Collaboration',
          description: 'Work together seamlessly',
          content: 'Assign team members, share notes, set reminders, and track who\'s doing what. Perfect for team-based selling.',
          targetElement: '#team-collaboration',
          position: 'right',
          completionCriteria: 'manual',
        },
        {
          id: 'closing',
          title: 'Closing the Deal',
          description: 'Complete the transaction',
          content: 'When it\'s time to close, our system guides you through final steps: document signing, payment processing, and commission calculation.',
          targetElement: '#closing-workflow',
          position: 'center',
          completionCriteria: 'manual',
        },
      ],
    });

    // Property Management Demo
    this.flows.set('property-management', {
      id: 'property-management',
      name: 'Property & Listing Management',
      description: 'Manage properties and listings like a pro',
      category: 'properties',
      duration: 6,
      featured: false,
      steps: [
        {
          id: 'properties-intro',
          title: 'Property Management',
          description: 'Organize and showcase your properties',
          content: 'Whether you\'re handling residential, commercial, or rental properties, our system keeps everything organized and accessible.',
          position: 'center',
          completionCriteria: 'manual',
        },
        {
          id: 'property-database',
          title: 'Centralized Property Database',
          description: 'All properties in one place',
          content: 'Your complete property inventory with photos, details, pricing history, and market analysis.',
          targetElement: '#properties-grid',
          position: 'top',
          completionCriteria: 'manual',
        },
        {
          id: 'listing-creation',
          title: 'Create Professional Listings',
          description: 'Showcase properties beautifully',
          content: 'Create stunning listings with photo galleries, virtual tours, detailed descriptions, and automated MLS syndication.',
          targetElement: '#listing-builder',
          position: 'right',
          completionCriteria: 'manual',
        },
        {
          id: 'market-analysis',
          title: 'Market Analysis & Pricing',
          description: 'Price competitively with data',
          content: 'Get automated market analysis, comparable sales, and pricing recommendations based on real market data.',
          targetElement: '#market-analysis',
          position: 'left',
          completionCriteria: 'manual',
        },
      ],
    });

    // Analytics Demo
    this.flows.set('analytics-reporting', {
      id: 'analytics-reporting',
      name: 'Analytics & Reporting',
      description: 'Harness the power of data for better decisions',
      category: 'analytics',
      duration: 4,
      featured: false,
      steps: [
        {
          id: 'analytics-intro',
          title: 'Data-Driven Success',
          description: 'Make informed decisions with powerful analytics',
          content: 'Transform your data into actionable insights with our comprehensive analytics suite.',
          position: 'center',
          completionCriteria: 'manual',
        },
        {
          id: 'performance-metrics',
          title: 'Performance Metrics',
          description: 'Track your key performance indicators',
          content: 'Monitor conversion rates, average deal size, time to close, and other crucial metrics.',
          targetElement: '#performance-widgets',
          position: 'bottom',
          completionCriteria: 'manual',
        },
        {
          id: 'reports',
          title: 'Custom Reports',
          description: 'Create reports tailored to your needs',
          content: 'Generate custom reports for different stakeholders - management, agents, or clients.',
          targetElement: '#reports-section',
          position: 'top',
          completionCriteria: 'manual',
        },
      ],
    });
  }
}

// React hook for demo management
export const useDemo = () => {
  const [manager] = useState(() => new DemoManager());
  const [progress, setProgress] = useState<DemoProgress | null>(manager.getCurrentProgress());

  React.useEffect(() => {
    const unsubscribe = manager.subscribe(setProgress);
    return unsubscribe;
  }, [manager]);

  return {
    manager,
    progress,
    currentStep: manager.getCurrentStep(),
    flows: manager.getDemoFlows(),
    featuredFlows: manager.getFeaturedFlows(),
    startDemo: (flowId: string) => manager.startDemo(flowId),
    nextStep: () => manager.nextStep(),
    previousStep: () => manager.previousStep(),
    goToStep: (step: number) => manager.goToStep(step),
    completeDemo: () => manager.completeDemo(),
    stopDemo: () => manager.stopDemo(),
  };
};

// Export singleton
export const demoManager = new DemoManager();
