export type RiskSeverity = 'Critical' | 'High' | 'Medium';
export type RiskFlag = {
  id: string;
  merchant: string;
  type: string;
  severity: RiskSeverity;
  trigger: string;
  timestamp: string;
  status: 'Open' | 'Under review' | 'Dismissed';
};
