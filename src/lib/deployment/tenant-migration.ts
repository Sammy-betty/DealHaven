// Tenant migration and early adopter management

export interface TenantMigrationConfig {
  enabled: boolean;
  migrationWaves: {
    wave1: { // Early adopters - 5%
      percentage: number;
      criteria: TenantCriteria;
      waitTime: number; // milliseconds
    };
    wave2: { // Beta users - 15%
      percentage: number;
      criteria: TenantCriteria;
      waitTime: number;
    };
    wave3: { // Standard rollout - 50%
      percentage: number;
      criteria: TenantCriteria;
      waitTime: number;
    };
    wave4: { // Full rollout - 100%
      percentage: number;
      criteria: TenantCriteria;
      waitTime: number;
    };
  };
  rollbackCriteria: {
    tenantErrorRate: number;
    tenantComplaintThreshold: number;
    criticalFeatureFailure: boolean;
  };
}

export interface TenantCriteria {
  size: 'small' | 'medium' | 'large' | 'enterprise' | 'any';
  tier: 'free' | 'starter' | 'professional' | 'enterprise' | 'any';
  region: string[];
  accountAge: number; // days
  activityLevel: 'low' | 'medium' | 'high' | 'any';
  optedInToBeta: boolean;
  businessType: string[];
  supportTier: 'basic' | 'premium' | 'enterprise' | 'any';
}

export interface TenantInfo {
  id: string;
  name: string;
  size: 'small' | 'medium' | 'large' | 'enterprise';
  tier: 'free' | 'starter' | 'professional' | 'enterprise';
  region: string;
  createdAt: Date;
  lastActivity: Date;
  businessType: string;
  supportTier: 'basic' | 'premium' | 'enterprise';
  optedInToBeta: boolean;
  userCount: number;
  monthlyRevenue: number;
  features: string[];
  migrationWave?: number;
  migrationStatus: 'pending' | 'migrating' | 'completed' | 'failed' | 'rolled_back';
  migrationStarted?: Date;
  migrationCompleted?: Date;
  errorCount: number;
  issueReports: TenantIssue[];
}

export interface TenantIssue {
  id: string;
  tenantId: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'bug' | 'performance' | 'feature' | 'data';
  description: string;
  reportedAt: Date;
  resolvedAt?: Date;
  impact: string;
}

export interface MigrationMetrics {
  totalTenants: number;
  migratedTenants: number;
  failedMigrations: number;
  rollbackCount: number;
  averageMigrationTime: number;
  successRate: number;
  currentWave: number;
  waveProgress: {
    [key: number]: {
      total: number;
      completed: number;
      failed: number;
      inProgress: number;
    };
  };
  criticalIssues: TenantIssue[];
}

export class TenantMigrationManager {
  private config: TenantMigrationConfig;
  private tenants: Map<string, TenantInfo> = new Map();
  private migrationQueue: string[] = [];
  private currentWave = 1;
  private migrationStartTime: Date | null = null;

  constructor(config: TenantMigrationConfig) {
    this.config = config;
    this.loadTenantData();
  }

  // Initialize tenant migration
  async initializeMigration(): Promise<void> {
    if (!this.config.enabled) {
      console.info('Tenant migration disabled');
      return;
    }

    console.info('Initializing tenant migration process');
    this.migrationStartTime = new Date();

    // Load and categorize tenants
    await this.loadAndCategorizeTenants();
    
    // Start with wave 1 (early adopters)
    await this.startWave(1);
  }

  // Start migration wave
  private async startWave(waveNumber: number): Promise<void> {
    const waveConfig = this.getWaveConfig(waveNumber);
    if (!waveConfig) {
      console.error(`Invalid wave number: ${waveNumber}`);
      return;
    }

    console.info(`Starting migration wave ${waveNumber}`);
    this.currentWave = waveNumber;

    const eligibleTenants = this.getEligibleTenants(waveConfig.criteria);
    const waveSize = Math.ceil(eligibleTenants.length * waveConfig.percentage / 100);
    const waveTenants = this.selectTenantsForWave(eligibleTenants, waveSize);

    console.info(`Wave ${waveNumber}: Migrating ${waveTenants.length} tenants`);

    // Migrate tenants in parallel batches
    const batchSize = 5; // Process 5 tenants at a time
    for (let i = 0; i < waveTenants.length; i += batchSize) {
      const batch = waveTenants.slice(i, i + batchSize);
      await Promise.all(batch.map(tenant => this.migrateTenant(tenant)));
      
      // Small delay between batches
      await this.delay(1000);
    }

    // Wait before starting next wave
    setTimeout(() => {
      this.evaluateWaveSuccess(waveNumber);
    }, waveConfig.waitTime);
  }

  // Migrate individual tenant
  private async migrateTenant(tenant: TenantInfo): Promise<void> {
    try {
      console.info(`Migrating tenant: ${tenant.name} (${tenant.id})`);
      
      tenant.migrationStatus = 'migrating';
      tenant.migrationStarted = new Date();
      tenant.errorCount = 0;

      // Perform tenant-specific migration steps
      await this.performTenantMigration(tenant);

      tenant.migrationStatus = 'completed';
      tenant.migrationCompleted = new Date();
      
      console.info(`Successfully migrated tenant: ${tenant.name}`);
      
    } catch (error) {
      console.error(`Failed to migrate tenant ${tenant.name}:`, error);
      
      tenant.migrationStatus = 'failed';
      tenant.errorCount++;
      
      // Report migration failure
      await this.reportMigrationFailure(tenant, error instanceof Error ? error.message : String(error));
      
      // Attempt rollback if needed
      if (tenant.errorCount >= 3) {
        await this.rollbackTenant(tenant);
      }
    }
  }

  // Perform actual tenant migration
  private async performTenantMigration(tenant: TenantInfo): Promise<void> {
    const steps = [
      () => this.validateTenantData(tenant),
      () => this.backupTenantData(tenant),
      () => this.updateTenantSchema(tenant),
      () => this.migrateFeatureFlags(tenant),
      () => this.updateTenantConfiguration(tenant),
      () => this.validateMigration(tenant),
      () => this.notifyTenantUsers(tenant),
    ];

    for (const step of steps) {
      await step();
      await this.delay(500); // Small delay between steps
    }
  }

  // Migration steps
  private async validateTenantData(tenant: TenantInfo): Promise<void> {
    // Validate tenant data integrity
    console.debug(`Validating data for tenant ${tenant.id}`);
    
    const response = await fetch(`/api/admin/tenants/${tenant.id}/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Data validation failed: ${response.statusText}`);
    }
  }

  private async backupTenantData(tenant: TenantInfo): Promise<void> {
    console.debug(`Backing up data for tenant ${tenant.id}`);
    
    const response = await fetch(`/api/admin/tenants/${tenant.id}/backup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Backup failed: ${response.statusText}`);
    }
  }

  private async updateTenantSchema(tenant: TenantInfo): Promise<void> {
    console.debug(`Updating schema for tenant ${tenant.id}`);
    
    const response = await fetch(`/api/admin/tenants/${tenant.id}/schema`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: '2.0' }),
    });

    if (!response.ok) {
      throw new Error(`Schema update failed: ${response.statusText}`);
    }
  }

  private async migrateFeatureFlags(tenant: TenantInfo): Promise<void> {
    console.debug(`Migrating feature flags for tenant ${tenant.id}`);
    
    const newFeatures = this.getNewFeaturesForTenant(tenant);
    
    const response = await fetch(`/api/admin/tenants/${tenant.id}/features`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ features: newFeatures }),
    });

    if (!response.ok) {
      throw new Error(`Feature migration failed: ${response.statusText}`);
    }
  }

  private async updateTenantConfiguration(tenant: TenantInfo): Promise<void> {
    console.debug(`Updating configuration for tenant ${tenant.id}`);
    
    const newConfig = this.getUpdatedConfigForTenant(tenant);
    
    const response = await fetch(`/api/admin/tenants/${tenant.id}/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newConfig),
    });

    if (!response.ok) {
      throw new Error(`Configuration update failed: ${response.statusText}`);
    }
  }

  private async validateMigration(tenant: TenantInfo): Promise<void> {
    console.debug(`Validating migration for tenant ${tenant.id}`);
    
    const response = await fetch(`/api/admin/tenants/${tenant.id}/validate-migration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Migration validation failed: ${response.statusText}`);
    }
  }

  private async notifyTenantUsers(tenant: TenantInfo): Promise<void> {
    console.debug(`Notifying users for tenant ${tenant.id}`);
    
    const response = await fetch(`/api/admin/tenants/${tenant.id}/notify-migration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject: 'Account Successfully Updated',
        template: 'migration_complete',
      }),
    });

    if (!response.ok) {
      console.warn(`Failed to notify users for tenant ${tenant.id}`);
      // Don't fail migration for notification failure
    }
  }

  // Rollback tenant migration
  private async rollbackTenant(tenant: TenantInfo): Promise<void> {
    try {
      console.warn(`Rolling back migration for tenant: ${tenant.name}`);
      
      tenant.migrationStatus = 'rolled_back';
      
      const response = await fetch(`/api/admin/tenants/${tenant.id}/rollback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Rollback failed: ${response.statusText}`);
      }

      // Notify stakeholders
      await this.notifyRollback(tenant);
      
    } catch (error) {
      console.error(`Rollback failed for tenant ${tenant.name}:`, error);
    }
  }

  // Evaluate wave success and decide on next steps
  private async evaluateWaveSuccess(waveNumber: number): Promise<void> {
    const metrics = this.calculateWaveMetrics(waveNumber);
    const shouldProceed = this.shouldProceedToNextWave(metrics);

    console.info(`Wave ${waveNumber} evaluation:`, {
      successRate: `${metrics.successRate.toFixed(2)}%`,
      totalTenants: metrics.totalTenants,
      failed: metrics.failedMigrations,
      shouldProceed,
    });

    if (shouldProceed && waveNumber < 4) {
      // Proceed to next wave
      setTimeout(() => {
        this.startWave(waveNumber + 1);
      }, 5000); // 5 second delay between waves
    } else if (!shouldProceed) {
      // Pause migration and alert
      console.error(`Migration paused after wave ${waveNumber} due to high failure rate`);
      await this.pauseMigration(`Wave ${waveNumber} failure rate too high`);
    } else {
      // Migration complete
      console.info('Tenant migration completed successfully');
      await this.completeMigration();
    }
  }

  // Calculate metrics for a wave
  private calculateWaveMetrics(waveNumber: number): MigrationMetrics {
    const waveTenants = Array.from(this.tenants.values()).filter(
      tenant => tenant.migrationWave === waveNumber
    );

    const completed = waveTenants.filter(t => t.migrationStatus === 'completed').length;
    const failed = waveTenants.filter(t => t.migrationStatus === 'failed').length;
    const rolledBack = waveTenants.filter(t => t.migrationStatus === 'rolled_back').length;

    const totalMigrationTime = waveTenants
      .filter(t => t.migrationStarted && t.migrationCompleted)
      .reduce((sum, t) => {
        const duration = t.migrationCompleted!.getTime() - t.migrationStarted!.getTime();
        return sum + duration;
      }, 0);

    const avgMigrationTime = completed > 0 ? totalMigrationTime / completed : 0;
    const successRate = waveTenants.length > 0 ? (completed / waveTenants.length) * 100 : 0;

    return {
      totalTenants: waveTenants.length,
      migratedTenants: completed,
      failedMigrations: failed,
      rollbackCount: rolledBack,
      averageMigrationTime: avgMigrationTime,
      successRate,
      currentWave: waveNumber,
      waveProgress: {
        [waveNumber]: {
          total: waveTenants.length,
          completed,
          failed,
          inProgress: waveTenants.filter(t => t.migrationStatus === 'migrating').length,
        },
      },
      criticalIssues: this.getCriticalIssues(),
    };
  }

  // Determine if should proceed to next wave
  private shouldProceedToNextWave(metrics: MigrationMetrics): boolean {
    // Don't proceed if success rate is too low
    if (metrics.successRate < 90) {
      return false;
    }

    // Don't proceed if there are critical issues
    const criticalIssues = metrics.criticalIssues.filter(
      issue => issue.severity === 'critical' && !issue.resolvedAt
    );
    if (criticalIssues.length > 0) {
      return false;
    }

    return true;
  }

  // Get eligible tenants for wave criteria
  private getEligibleTenants(criteria: TenantCriteria): TenantInfo[] {
    return Array.from(this.tenants.values()).filter(tenant => {
      // Size check
      if (criteria.size !== 'any' && tenant.size !== criteria.size) {
        return false;
      }

      // Tier check
      if (criteria.tier !== 'any' && tenant.tier !== criteria.tier) {
        return false;
      }

      // Region check
      if (criteria.region.length > 0 && !criteria.region.includes(tenant.region)) {
        return false;
      }

      // Account age check
      const accountAge = (Date.now() - tenant.createdAt.getTime()) / (1000 * 60 * 60 * 24);
      if (accountAge < criteria.accountAge) {
        return false;
      }

      // Beta opt-in check
      if (criteria.optedInToBeta && !tenant.optedInToBeta) {
        return false;
      }

      // Business type check
      if (criteria.businessType.length > 0 && !criteria.businessType.includes(tenant.businessType)) {
        return false;
      }

      // Support tier check
      if (criteria.supportTier !== 'any' && tenant.supportTier !== criteria.supportTier) {
        return false;
      }

      // Activity level check
      if (criteria.activityLevel !== 'any') {
        const activityLevel = this.calculateActivityLevel(tenant);
        if (activityLevel !== criteria.activityLevel) {
          return false;
        }
      }

      return true;
    });
  }

  // Select tenants for wave (prioritize high-value, low-risk)
  private selectTenantsForWave(eligible: TenantInfo[], count: number): TenantInfo[] {
    // Sort by priority (high-value, low-risk first)
    const sorted = eligible.sort((a, b) => {
      const scoreA = this.calculateTenantPriority(a);
      const scoreB = this.calculateTenantPriority(b);
      return scoreB - scoreA;
    });

    const selected = sorted.slice(0, count);
    
    // Mark tenants with their wave
    selected.forEach(tenant => {
      tenant.migrationWave = this.currentWave;
    });

    return selected;
  }

  // Calculate tenant priority for migration order
  private calculateTenantPriority(tenant: TenantInfo): number {
    let score = 0;

    // Revenue contribution (higher = more priority)
    score += Math.min(tenant.monthlyRevenue / 1000, 10);

    // User count (more users = more validation value)
    score += Math.min(tenant.userCount / 10, 5);

    // Account age (older = more stable)
    const ageInDays = (Date.now() - tenant.createdAt.getTime()) / (1000 * 60 * 60 * 24);
    score += Math.min(ageInDays / 30, 5); // Max 5 points for accounts older than 150 days

    // Beta opt-in (willing to test = higher priority)
    if (tenant.optedInToBeta) score += 3;

    // Support tier (premium = higher priority for feedback)
    if (tenant.supportTier === 'enterprise') score += 3;
    else if (tenant.supportTier === 'premium') score += 2;

    // Deduct for previous errors
    score -= tenant.errorCount * 2;

    return score;
  }

  // Helper methods
  private calculateActivityLevel(tenant: TenantInfo): 'low' | 'medium' | 'high' {
    const daysSinceActivity = (Date.now() - tenant.lastActivity.getTime()) / (1000 * 60 * 60 * 24);
    
    if (daysSinceActivity <= 1) return 'high';
    if (daysSinceActivity <= 7) return 'medium';
    return 'low';
  }

  private getWaveConfig(waveNumber: number) {
    const waves = this.config.migrationWaves;
    switch (waveNumber) {
      case 1: return waves.wave1;
      case 2: return waves.wave2;
      case 3: return waves.wave3;
      case 4: return waves.wave4;
      default: return null;
    }
  }

  private getNewFeaturesForTenant(tenant: TenantInfo): string[] {
    const baseFeatures = ['new_dashboard', 'improved_analytics', 'enhanced_security'];
    
    // Add tier-specific features
    if (tenant.tier === 'enterprise' || tenant.tier === 'professional') {
      baseFeatures.push('advanced_reporting', 'api_access');
    }
    
    if (tenant.tier === 'enterprise') {
      baseFeatures.push('white_label', 'custom_integrations');
    }

    return baseFeatures;
  }

  private getUpdatedConfigForTenant(tenant: TenantInfo): any {
    return {
      version: '2.0',
      features: this.getNewFeaturesForTenant(tenant),
      settings: {
        theme: 'modern',
        notifications: true,
        analytics: tenant.tier !== 'free',
      },
    };
  }

  private getCriticalIssues(): TenantIssue[] {
    const allIssues: TenantIssue[] = [];
    
    this.tenants.forEach(tenant => {
      allIssues.push(...tenant.issueReports);
    });

    return allIssues.filter(
      issue => issue.severity === 'critical' && !issue.resolvedAt
    );
  }

  // Utility methods
  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async loadTenantData(): Promise<void> {
    // This would load from your actual tenant database
    console.info('Loading tenant data for migration');
  }

  private async loadAndCategorizeTenants(): Promise<void> {
    // This would categorize tenants based on criteria
    console.info('Categorizing tenants for migration waves');
  }

  private async reportMigrationFailure(tenant: TenantInfo, error: string): Promise<void> {
    console.error(`Migration failure reported for ${tenant.name}: ${error}`);
  }

  private async pauseMigration(reason: string): Promise<void> {
    console.warn(`Migration paused: ${reason}`);
  }

  private async completeMigration(): Promise<void> {
    console.info('All tenant migrations completed successfully');
  }

  private async notifyRollback(tenant: TenantInfo): Promise<void> {
    console.warn(`Rollback notification sent for tenant: ${tenant.name}`);
  }
}

// Default migration configuration
export const defaultMigrationConfig: TenantMigrationConfig = {
  enabled: true,
  migrationWaves: {
    wave1: {
      percentage: 5,
      criteria: {
        size: 'any',
        tier: 'any',
        region: [],
        accountAge: 30,
        activityLevel: 'high',
        optedInToBeta: true,
        businessType: [],
        supportTier: 'any',
      },
      waitTime: 30 * 60 * 1000, // 30 minutes
    },
    wave2: {
      percentage: 15,
      criteria: {
        size: 'any',
        tier: 'professional',
        region: [],
        accountAge: 14,
        activityLevel: 'medium',
        optedInToBeta: false,
        businessType: [],
        supportTier: 'premium',
      },
      waitTime: 60 * 60 * 1000, // 1 hour
    },
    wave3: {
      percentage: 50,
      criteria: {
        size: 'any',
        tier: 'any',
        region: [],
        accountAge: 7,
        activityLevel: 'any',
        optedInToBeta: false,
        businessType: [],
        supportTier: 'any',
      },
      waitTime: 2 * 60 * 60 * 1000, // 2 hours
    },
    wave4: {
      percentage: 100,
      criteria: {
        size: 'any',
        tier: 'any',
        region: [],
        accountAge: 0,
        activityLevel: 'any',
        optedInToBeta: false,
        businessType: [],
        supportTier: 'any',
      },
      waitTime: 0,
    },
  },
  rollbackCriteria: {
    tenantErrorRate: 0.1, // 10%
    tenantComplaintThreshold: 5,
    criticalFeatureFailure: true,
  },
};

// Export singleton
export const tenantMigrationManager = new TenantMigrationManager(defaultMigrationConfig);
