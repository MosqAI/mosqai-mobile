// Health companion, household reporting, Care Connect and notifications (/v1).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { Species } from './types';

export type Classification = 'SUSPECTED' | 'TEST_CONFIRMED' | 'UNVERIFIED' | 'TESTED_NEGATIVE';
export type Basis = 'SYMPTOMS' | 'PROVIDER' | 'TEST';
export type TestStatus = 'NOT_TESTED' | 'AWAITING' | 'POSITIVE' | 'NEGATIVE' | 'UNKNOWN';
export type Progress = 'OPEN' | 'IMPROVING' | 'RECOVERED' | 'CLOSED';

export interface Disease {
  code: string;
  name: string;
  category: string;
  support: 'FULL' | 'AWARENESS';
  vectors: Species[];
  vectorNote: string;
  content: { summary: string; symptoms: string[]; urgentSigns: string[]; prevention: string[]; care: string };
  testTypes: string[];
  reportBases: Basis[];
  checkInQuestion: string;
  followUpSteps: ('CARE' | 'TEST' | 'PROGRESS')[];
  sourceTitle: string;
  sourceUrl: string;
  validated: boolean;
}

export interface Household {
  code: string;
  areaName: string;
  district: string;
  size: number;
  shareConsent: boolean;
  lastCheckInAt: string | null;
  checkInDueAt: string;
}

export interface HealthReport {
  id: string;
  diseaseCode: string;
  diseaseName: string;
  testTypes: string[];
  followUpSteps: Disease['followUpSteps'];
  people: number;
  basis: Basis;
  symptoms: string[];
  onsetDate: string | null;
  visitedCare: boolean | null;
  testStatus: TestStatus;
  testType: string | null;
  testDate: string | null;
  classification: Classification;
  progress: Progress;
  followUpDueAt: string | null;
  source: 'SELF_REPORTED' | 'DEMO';
  reportedAt: string;
  updatedAt: string;
  updates?: { at: string; via: 'APP' | 'COMPANION'; changes: Record<string, unknown> }[];
}

export interface Insights {
  days: number;
  devices: number;
  reportingDevices: number;
  isDemo: boolean;
  total: number;
  previousTotal: number | null;
  today: number | null;
  change: number | null;
  coverage: number;
  species: Record<Species | 'UNIDENTIFIED', number>;
  daily: { date: string; captures: number | null }[];
  latest: { id: string; deviceId: string; capturedAt: string; species: Species | null; mosquitoes: number | null } | null;
}

export type CompanionAction = 'CALL' | 'CARE' | 'REPORT' | 'CHECK_IN' | 'CONSENT' | 'INSIGHTS' | 'DISEASES' | 'DEVICES';
export interface CompanionReply {
  messages: string[];
  urgent: boolean;
  saved: boolean;
  choices: { id: string; label: string }[];
  actions: CompanionAction[];
  state: unknown;
  sources: { title: string; url: string }[];
}

export interface Care {
  origin: { name: string; lat: number; lng: number } | null;
  emergency: { number: string };
  facilities: {
    id: string;
    name: string;
    kind: 'HOSPITAL' | 'HEALTH_CENTRE' | 'HEALTH_POST' | 'CLINIC';
    address: string;
    district: string;
    lat: number;
    lng: number;
    phone: string | null;
    services: string[];
    verificationSource: string;
    verifiedAt: string;
    distanceKm: number | null;
  }[];
}

export interface AppNotification {
  id: string;
  kind: 'POWER' | 'MODE' | 'CONNECTIVITY' | 'SCHEDULE' | 'CAPTURES' | 'FOLLOW_UP' | 'CHECK_IN';
  value: string;
  subject: string;
  target: string | null;
  at: string;
  read: boolean;
}

export interface DeviceActivity {
  performance: { days: number; reportedDays: number; captures: number; disconnections: number; signalDbm: number | null };
  events: { id: string; kind: 'POWER' | 'MODE' | 'CONNECTIVITY' | 'SCHEDULE'; value: string; at: string }[];
  schedules: { id: string; action: 'ON' | 'OFF'; time: string; days: number[]; enabled: boolean }[];
}

/** How often live screens ask again: there are no push notifications yet. */
const LIVE_MS = 30_000;

export const useInsights = (days = 7) =>
  useQuery({ queryKey: ['insights', days], queryFn: () => api<Insights>(`/me/insights?days=${days}`), refetchInterval: LIVE_MS });
export const useNotifications = () =>
  useQuery({
    queryKey: ['notifications'],
    queryFn: () => api<{ unread: number; items: AppNotification[] }>('/me/notifications'),
    refetchInterval: LIVE_MS,
  });
export const useDeviceActivity = (id: string) =>
  useQuery({ queryKey: ['devices', id, 'activity'], queryFn: () => api<DeviceActivity>(`/devices/${id}/activity`) });
export const useDiseases = () => useQuery({ queryKey: ['diseases'], queryFn: () => api<Disease[]>('/diseases') });
export const useHousehold = () =>
  useQuery({ queryKey: ['health', 'household'], queryFn: () => api<{ household: Household | null }>('/me/health') });
export const useHealthAreas = () =>
  useQuery({ queryKey: ['health', 'areas'], queryFn: () => api<{ name: string; district: string }[]>('/me/health/areas') });
export const useHealthReports = () =>
  useQuery({ queryKey: ['health', 'reports'], queryFn: () => api<HealthReport[]>('/me/health/reports') });
export const useHealthReport = (id: string) =>
  useQuery({ queryKey: ['health', 'report', id], queryFn: () => api<HealthReport>(`/me/health/reports/${id}`) });
export const useCare = () => useQuery({ queryKey: ['care'], queryFn: () => api<Care>('/me/care') });

/** Everything health writes can change is refreshed after any of them. */
function useHealthMutation<I, O = unknown>(mutationFn: (input: I) => Promise<O>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      for (const key of ['health', 'notifications', 'care']) void qc.invalidateQueries({ queryKey: [key] });
    },
  });
}

export const useRegisterHousehold = () =>
  useHealthMutation((json: { areaName: string; size: number; storeConsent: true; shareConsent: boolean }) =>
    api('/me/health', { method: 'POST', json }));
export const useUpdateHousehold = () =>
  useHealthMutation((json: { areaName?: string; size?: number; shareConsent?: boolean }) =>
    api('/me/health', { method: 'PATCH', json }));
export const useEraseHealth = () => useHealthMutation((_: void) => api('/me/health', { method: 'DELETE' }));
export const useCheckIn = () =>
  useHealthMutation((json: { anyoneIll: boolean; concerns: string[] }) => api('/me/health/check-ins', { method: 'POST', json }));
export const useCreateReport = () =>
  useHealthMutation((json: object) => api<HealthReport>('/me/health/reports', { method: 'POST', json }));
export const useUpdateReport = (id: string) =>
  useHealthMutation((json: object) => api<HealthReport>(`/me/health/reports/${id}`, { method: 'PATCH', json }));
export const useDeleteReport = (id: string) =>
  useHealthMutation((_: void) => api(`/me/health/reports/${id}`, { method: 'DELETE' }));
export const useMarkRead = () => useHealthMutation((_: void) => api('/me/notifications/read', { method: 'POST' }));

export function useCompanion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (json: { message: string; state: unknown; language: string }) =>
      api<CompanionReply>('/me/companion', { method: 'POST', json }),
    onSuccess: (r) => {
      if (!r.saved) return;
      for (const key of ['health', 'notifications']) void qc.invalidateQueries({ queryKey: [key] });
    },
  });
}
