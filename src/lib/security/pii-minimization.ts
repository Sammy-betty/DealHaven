import { supabase } from '@/integrations/supabase/client';
import CryptoJS from 'crypto-js';

export interface PIIClassification {
  table_name: string;
  column_name: string;
  pii_type: 'email' | 'phone' | 'name' | 'address' | 'ssn' | 'financial' | 'health' | 'biometric' | 'other';
  sensitivity_level: 'low' | 'medium' | 'high' | 'critical';
  encryption_required: boolean;
  pseudonymization_method?: 'hash' | 'encrypt' | 'tokenize' | 'mask';
  retention_days?: number;
  access_control_level: 'public' | 'internal' | 'confidential' | 'restricted';
}

export interface DataMinimizationRule {
  id: string;
  tenant_id: string;
  rule_name: string;
  description: string;
  table_name: string;
  conditions: Record<string, any>;
  actions: {
    delete_after_days?: number;
    pseudonymize_after_days?: number;
    archive_after_days?: number;
    fields_to_minimize: string[];
  };
  is_active: boolean;
  created_by: string;
  created_at: string;
}

export interface EncryptionKey {
  id: string;
  key_name: string;
  tenant_id?: string;
  algorithm: 'AES-256' | 'RSA-2048' | 'ChaCha20';
  key_purpose: 'field_encryption' | 'file_encryption' | 'token_encryption';
  created_at: string;
  rotated_at?: string;
  expires_at?: string;
}

class PIIMinimizationService {
  private readonly PII_CLASSIFICATIONS: PIIClassification[] = [
    // Personal identifiers
    { table_name: 'leads', column_name: 'email', pii_type: 'email', sensitivity_level: 'medium', encryption_required: false, access_control_level: 'internal' },
    { table_name: 'leads', column_name: 'phone', pii_type: 'phone', sensitivity_level: 'medium', encryption_required: false, access_control_level: 'internal' },
    { table_name: 'leads', column_name: 'name', pii_type: 'name', sensitivity_level: 'low', encryption_required: false, access_control_level: 'internal' },
    { table_name: 'leads', column_name: 'address', pii_type: 'address', sensitivity_level: 'medium', encryption_required: false, access_control_level: 'internal' },
    
    // Client data
    { table_name: 'clients', column_name: 'email', pii_type: 'email', sensitivity_level: 'medium', encryption_required: false, access_control_level: 'internal' },
    { table_name: 'clients', column_name: 'phone', pii_type: 'phone', sensitivity_level: 'medium', encryption_required: false, access_control_level: 'internal' },
    { table_name: 'clients', column_name: 'full_name', pii_type: 'name', sensitivity_level: 'low', encryption_required: false, access_control_level: 'internal' },
    { table_name: 'clients', column_name: 'address', pii_type: 'address', sensitivity_level: 'medium', encryption_required: false, access_control_level: 'internal' },
    { table_name: 'clients', column_name: 'ssn', pii_type: 'ssn', sensitivity_level: 'critical', encryption_required: true, access_control_level: 'restricted' },
    
    // Financial data
    { table_name: 'payments', column_name: 'stripe_customer_id', pii_type: 'financial', sensitivity_level: 'high', encryption_required: true, access_control_level: 'confidential' },
    { table_name: 'payments', column_name: 'payment_method_id', pii_type: 'financial', sensitivity_level: 'high', encryption_required: true, access_control_level: 'confidential' },
    
    // Communication logs
    { table_name: 'email_logs', column_name: 'to_email', pii_type: 'email', sensitivity_level: 'medium', encryption_required: false, access_control_level: 'internal' },
    { table_name: 'sms_logs', column_name: 'to_phone', pii_type: 'phone', sensitivity_level: 'medium', encryption_required: false, access_control_level: 'internal' },
    
    // Document signatures
    { table_name: 'esignature_recipients', column_name: 'email', pii_type: 'email', sensitivity_level: 'medium', encryption_required: false, access_control_level: 'internal' },
    
    // System logs with PII
    { table_name: 'audit_logs', column_name: 'ip_address', pii_type: 'other', sensitivity_level: 'low', encryption_required: false, access_control_level: 'internal' },
  ];

  // Field-level encryption
  async encryptField(value: string, fieldType: string, tenantId: string): Promise<string> {
    try {
      const encryptionKey = await this.getEncryptionKey('field_encryption', tenantId);
      
      // Use different encryption methods based on field type
      switch (fieldType) {
        case 'ssn':
        case 'financial':
          return this.encryptSensitiveField(value, encryptionKey);
        case 'email':
        case 'phone':
          return this.encryptPersonalField(value, encryptionKey);
        default:
          return this.encryptGeneralField(value, encryptionKey);
      }
    } catch (error) {
      console.error('Error encrypting field:', error);
      throw new Error('Failed to encrypt field');
    }
  }

  async decryptField(encryptedValue: string, fieldType: string, tenantId: string): Promise<string> {
    try {
      const encryptionKey = await this.getEncryptionKey('field_encryption', tenantId);
      
      switch (fieldType) {
        case 'ssn':
        case 'financial':
          return this.decryptSensitiveField(encryptedValue, encryptionKey);
        case 'email':
        case 'phone':
          return this.decryptPersonalField(encryptedValue, encryptionKey);
        default:
          return this.decryptGeneralField(encryptedValue, encryptionKey);
      }
    } catch (error) {
      console.error('Error decrypting field:', error);
      throw new Error('Failed to decrypt field');
    }
  }

  // Pseudonymization
  async pseudonymizeField(value: string, method: 'hash' | 'tokenize' | 'mask', fieldType: string): Promise<string> {
    switch (method) {
      case 'hash':
        return this.hashField(value, fieldType);
      case 'tokenize':
        return this.tokenizeField(value, fieldType);
      case 'mask':
        return this.maskField(value, fieldType);
      default:
        throw new Error('Unknown pseudonymization method');
    }
  }

  private hashField(value: string, fieldType: string): string {
    // Use SHA-256 for irreversible hashing
    const salt = process.env.PII_HASH_SALT || 'default-salt-change-in-production';
    return CryptoJS.SHA256(value + salt).toString();
  }

  private tokenizeField(value: string, fieldType: string): string {
    // Generate a random token that maps to the original value
    const token = this.generateToken(fieldType);
    // In production, store mapping in secure token vault
    this.storeTokenMapping(token, value);
    return token;
  }

  private maskField(value: string, fieldType: string): string {
    switch (fieldType) {
      case 'email':
        const [localPart, domain] = value.split('@');
        if (localPart.length <= 2) return value;
        return `${localPart.substring(0, 2)}***@${domain}`;
      
      case 'phone':
        if (value.length < 4) return value;
        return `***-***-${value.slice(-4)}`;
      
      case 'ssn':
        if (value.length < 4) return value;
        return `***-**-${value.slice(-4)}`;
      
      case 'name':
        const parts = value.split(' ');
        return parts.map((part, index) => 
          index === 0 || index === parts.length - 1 
            ? part 
            : part.charAt(0) + '*'.repeat(Math.max(0, part.length - 1))
        ).join(' ');
      
      default:
        return value.length > 4 
          ? value.substring(0, 2) + '*'.repeat(value.length - 4) + value.slice(-2)
          : '*'.repeat(value.length);
    }
  }

  // Data minimization rules
  async createMinimizationRule(rule: {
    tenant_id: string;
    rule_name: string;
    description: string;
    table_name: string;
    conditions: Record<string, any>;
    actions: {
      delete_after_days?: number;
      pseudonymize_after_days?: number;
      archive_after_days?: number;
      fields_to_minimize: string[];
    };
    created_by: string;
  }): Promise<DataMinimizationRule> {
    try {
      const { data, error } = await supabase
        .from('data_minimization_rules')
        .insert({
          ...rule,
          is_active: true,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      await this.logPIIEvent('minimization_rule_created', {
        rule_id: data.id,
        rule_name: rule.rule_name,
        table_name: rule.table_name,
      }, rule.tenant_id);

      return data;
    } catch (error) {
      console.error('Error creating minimization rule:', error);
      throw new Error('Failed to create minimization rule');
    }
  }

  async applyMinimizationRules(tenantId?: string): Promise<{
    processed_records: number;
    minimized_fields: number;
    errors: string[];
  }> {
    try {
      let query = supabase.from('data_minimization_rules').select('*').eq('is_active', true);
      
      if (tenantId) {
        query = query.eq('tenant_id', tenantId);
      }

      const { data: rules, error } = await query;
      
      if (error) throw error;

      let processedRecords = 0;
      let minimizedFields = 0;
      const errors: string[] = [];

      for (const rule of rules || []) {
        try {
          const result = await this.applyMinimizationRule(rule);
          processedRecords += result.processed_records;
          minimizedFields += result.minimized_fields;
        } catch (ruleError) {
          errors.push(`Rule ${rule.rule_name}: ${ruleError}`);
        }
      }

      return { processed_records: processedRecords, minimized_fields: minimizedFields, errors };
    } catch (error) {
      console.error('Error applying minimization rules:', error);
      return { processed_records: 0, minimized_fields: 0, errors: [error.message] };
    }
  }

  private async applyMinimizationRule(rule: DataMinimizationRule): Promise<{
    processed_records: number;
    minimized_fields: number;
  }> {
    let processedRecords = 0;
    let minimizedFields = 0;

    // Get records that match the rule conditions
    const records = await this.getRecordsForRule(rule);

    for (const record of records) {
      const now = new Date();
      const recordDate = new Date(record.created_at);
      const daysSinceCreation = Math.floor((now.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24));

      const updates: Record<string, any> = {};
      let hasUpdates = false;

      // Apply pseudonymization
      if (rule.actions.pseudonymize_after_days && daysSinceCreation >= rule.actions.pseudonymize_after_days) {
        for (const field of rule.actions.fields_to_minimize) {
          if (record[field] && !record[field].startsWith('PSEUDO_')) {
            const classification = this.getPIIClassification(rule.table_name, field);
            if (classification) {
              const pseudonymizedValue = await this.pseudonymizeField(
                record[field], 
                classification.pseudonymization_method || 'mask',
                classification.pii_type
              );
              updates[field] = `PSEUDO_${pseudonymizedValue}`;
              hasUpdates = true;
              minimizedFields++;
            }
          }
        }
      }

      // Apply archival
      if (rule.actions.archive_after_days && daysSinceCreation >= rule.actions.archive_after_days) {
        await this.archiveRecord(rule.table_name, record);
      }

      // Apply deletion
      if (rule.actions.delete_after_days && daysSinceCreation >= rule.actions.delete_after_days) {
        await supabase.from(rule.table_name).delete().eq('id', record.id);
        processedRecords++;
        continue;
      }

      // Update record with pseudonymized fields
      if (hasUpdates) {
        await supabase
          .from(rule.table_name)
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq('id', record.id);
        
        processedRecords++;
      }
    }

    return { processed_records: processedRecords, minimized_fields: minimizedFields };
  }

  private async getRecordsForRule(rule: DataMinimizationRule): Promise<any[]> {
    let query = supabase.from(rule.table_name).select('*');
    
    // Apply conditions
    for (const [column, value] of Object.entries(rule.conditions)) {
      if (column === 'tenant_id') {
        query = query.eq(column, value);
      } else if (typeof value === 'object' && value.operator) {
        switch (value.operator) {
          case 'gt':
            query = query.gt(column, value.value);
            break;
          case 'lt':
            query = query.lt(column, value.value);
            break;
          case 'gte':
            query = query.gte(column, value.value);
            break;
          case 'lte':
            query = query.lte(column, value.value);
            break;
          case 'eq':
            query = query.eq(column, value.value);
            break;
          case 'neq':
            query = query.neq(column, value.value);
            break;
        }
      } else {
        query = query.eq(column, value);
      }
    }

    const { data, error } = await query.limit(100); // Process in batches
    
    if (error) throw error;
    return data || [];
  }

  private async archiveRecord(tableName: string, record: any): Promise<void> {
    await supabase
      .from('archived_pii_records')
      .insert({
        tenant_id: record.tenant_id,
        original_table: tableName,
        original_id: record.id,
        archived_data: record,
        archived_at: new Date().toISOString(),
      });
  }

  // Access control for PII fields
  async checkFieldAccess(
    tableName: string,
    columnName: string,
    userId: string,
    tenantId: string,
    action: 'read' | 'write' = 'read'
  ): Promise<boolean> {
    try {
      const classification = this.getPIIClassification(tableName, columnName);
      if (!classification) return true; // Non-PII fields are accessible

      // Get user role and permissions
      const { data: userRole } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('tenant_id', tenantId)
        .single();

      if (!userRole) return false;

      // Check access based on sensitivity level and user role
      switch (classification.access_control_level) {
        case 'public':
          return true;
        case 'internal':
          return ['admin', 'user', 'agent'].includes(userRole.role);
        case 'confidential':
          return ['admin', 'senior_agent'].includes(userRole.role);
        case 'restricted':
          return userRole.role === 'admin';
        default:
          return false;
      }
    } catch (error) {
      console.error('Error checking field access:', error);
      return false;
    }
  }

  // Encryption key management
  private async getEncryptionKey(purpose: string, tenantId?: string): Promise<string> {
    try {
      // In production, retrieve from Supabase vault
      const keyName = tenantId ? `${purpose}_${tenantId}` : purpose;
      
      const { data, error } = await supabase.rpc('vault_retrieve_secret', {
        secret_name: keyName,
      });

      if (error || !data) {
        // Generate new key if not exists
        const newKey = this.generateEncryptionKey();
        await supabase.rpc('vault_store_secret', {
          secret_name: keyName,
          secret_value: newKey,
        });
        return newKey;
      }

      return data;
    } catch (error) {
      console.error('Error getting encryption key:', error);
      // Fallback to environment variable (not recommended for production)
      return process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
    }
  }

  private generateEncryptionKey(): string {
    // Generate a 256-bit key for AES encryption
    return CryptoJS.lib.WordArray.random(32).toString();
  }

  // Encryption methods
  private encryptSensitiveField(value: string, key: string): string {
    return CryptoJS.AES.encrypt(value, key).toString();
  }

  private decryptSensitiveField(encryptedValue: string, key: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedValue, key);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  private encryptPersonalField(value: string, key: string): string {
    return CryptoJS.AES.encrypt(value, key).toString();
  }

  private decryptPersonalField(encryptedValue: string, key: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedValue, key);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  private encryptGeneralField(value: string, key: string): string {
    return CryptoJS.AES.encrypt(value, key).toString();
  }

  private decryptGeneralField(encryptedValue: string, key: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedValue, key);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  // Utility methods
  private generateToken(fieldType: string): string {
    const prefix = fieldType.substring(0, 3).toLowerCase();
    const randomPart = Math.random().toString(36).substring(2, 15);
    return `${prefix}_${randomPart}`;
  }

  private async storeTokenMapping(token: string, originalValue: string): Promise<void> {
    // In production, store in secure token vault
    await supabase
      .from('token_mappings')
      .insert({
        token,
        original_value_hash: CryptoJS.SHA256(originalValue).toString(),
        created_at: new Date().toISOString(),
      });
  }

  private getPIIClassification(tableName: string, columnName: string): PIIClassification | undefined {
    return this.PII_CLASSIFICATIONS.find(
      c => c.table_name === tableName && c.column_name === columnName
    );
  }

  // PII Discovery
  async scanForPII(tableName: string, tenantId: string): Promise<{
    table: string;
    potential_pii_fields: Array<{
      column: string;
      confidence: number;
      suggested_type: string;
      sample_values: string[];
    }>;
  }> {
    try {
      // Get table schema
      const { data: columns, error } = await supabase.rpc('get_table_columns', {
        table_name: tableName,
      });

      if (error) throw error;

      const potentialPIIFields = [];

      for (const column of columns || []) {
        // Sample data from the column
        const { data: sampleData } = await supabase
          .from(tableName)
          .select(column.column_name)
          .eq('tenant_id', tenantId)
          .limit(10);

        const sampleValues = sampleData?.map(row => row[column.column_name]).filter(Boolean) || [];
        
        if (sampleValues.length > 0) {
          const piiAnalysis = this.analyzePIIPatterns(column.column_name, sampleValues);
          
          if (piiAnalysis.confidence > 0.5) {
            potentialPIIFields.push({
              column: column.column_name,
              confidence: piiAnalysis.confidence,
              suggested_type: piiAnalysis.type,
              sample_values: sampleValues.slice(0, 3).map(val => this.maskField(String(val), piiAnalysis.type)),
            });
          }
        }
      }

      return {
        table: tableName,
        potential_pii_fields: potentialPIIFields,
      };
    } catch (error) {
      console.error('Error scanning for PII:', error);
      return {
        table: tableName,
        potential_pii_fields: [],
      };
    }
  }

  private analyzePIIPatterns(columnName: string, sampleValues: any[]): {
    confidence: number;
    type: string;
  } {
    const name = columnName.toLowerCase();
    const values = sampleValues.map(v => String(v));

    // Email detection
    if (name.includes('email') || values.some(v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) {
      return { confidence: 0.9, type: 'email' };
    }

    // Phone detection
    if (name.includes('phone') || name.includes('tel') || 
        values.some(v => /^\+?[\d\s\-\(\)]{10,}$/.test(v))) {
      return { confidence: 0.8, type: 'phone' };
    }

    // Name detection
    if (name.includes('name') || name.includes('first') || name.includes('last')) {
      return { confidence: 0.7, type: 'name' };
    }

    // Address detection
    if (name.includes('address') || name.includes('street') || name.includes('city')) {
      return { confidence: 0.7, type: 'address' };
    }

    // SSN detection
    if (name.includes('ssn') || name.includes('social') || 
        values.some(v => /^\d{3}-?\d{2}-?\d{4}$/.test(v))) {
      return { confidence: 0.95, type: 'ssn' };
    }

    return { confidence: 0, type: 'other' };
  }

  private async logPIIEvent(
    event: string,
    metadata?: Record<string, any>,
    tenantId?: string
  ) {
    try {
      await supabase
        .from('pii_audit_logs')
        .insert({
          tenant_id: tenantId,
          event_type: event,
          event_metadata: metadata || {},
          created_at: new Date().toISOString(),
        });
    } catch (error) {
      console.error('Error logging PII event:', error);
    }
  }
}

export const piiMinimizationService = new PIIMinimizationService();
