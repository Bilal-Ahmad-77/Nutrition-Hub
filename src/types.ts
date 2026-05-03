export type UserCondition = 'KIDNEY_DISEASE' | 'HEART_DISEASE' | 'CANCER' | 'GENERAL';

export interface HealthProfile {
  id: string;
  name: string;
  condition: UserCondition;
  age: number;
  weight: number;
  emergencyContact: {
    name: string;
    phone: string;
  };
}

export interface DailyPlan {
  diet: {
    eat: string[];
    avoid: string[];
  };
  exercise: {
    recommendations: string[];
    precautions: string[];
  };
  tips: string[];
}

export interface Hospital {
  id: string;
  name: string;
  distance: string;
  type: string;
  address: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}
