export interface FaceDetectionPayload {
  embedding: number[];
  matchScore: number;
  matchedEmployeeId?: string;
  livenessPassed: boolean;
  isObstructed: boolean;
  lightLevelLux: number;
}

export interface VisionRequestPayload {
  detectedFaces: FaceDetectionPayload[];
  cameraLocation: string;
}

export interface VisionProcessingResult {
  status: 'SUCCESS' | 'WARNING' | 'REJECTED' | 'ALERT' | 'ERROR';
  action?: string;
  message?: string;
  employeeId?: string;
  name?: string;
  attendanceId?: string;
}

export interface VisionApiResponse {
  executionTimeMs: number;
  slaPassed: boolean;
  results: VisionProcessingResult[];
}

export interface AttendanceRecord {
  id: string;
  employee_id: string;
  name: string;
  date: string;
  is_present: boolean;
  entry_time: string | null;
}

export interface UnidentifiedLog {
  id: string;
  timestamp: string;
  camera_location: string;
  status: 'UNRESOLVED' | 'DISMISSED' | 'REVIEWED';
}