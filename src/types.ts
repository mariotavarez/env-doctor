export interface EnvVar {
  key: string;
  value: string;
  line: number;
}

export interface ValidationIssue {
  type: 'missing' | 'extra' | 'empty' | 'suspicious' | 'weak-secret' | 'placeholder';
  severity: 'error' | 'warning' | 'info';
  key: string;
  message: string;
}

export interface CheckResult {
  envPath: string;
  examplePath: string;
  issues: ValidationIssue[];
  missingCount: number;
  extraCount: number;
  warningCount: number;
  score: number; // 0-100
  passed: boolean;
}
