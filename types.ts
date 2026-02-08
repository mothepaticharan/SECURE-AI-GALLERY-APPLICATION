
export enum PrivacyStatus {
  PENDING = 'PENDING',
  ANALYZING = 'ANALYZING',
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
  ERROR = 'ERROR'
}

export interface Photo {
  id: string;
  name: string;
  url: string;
  base64: string;
  status: PrivacyStatus;
  explanation?: string;
  timestamp: number;
  size: number;
}

export interface AnalysisResult {
  status: 'PUBLIC' | 'PRIVATE';
  explanation: string;
}

export type ViewMode = 'all' | 'public' | 'private';
