/**
 * Calendar API types from API Mock Data Catalog. No invention.
 */

export interface ProjectTaskApiTask {
  id: string;
  task_name: string;
  is_active: boolean;
  is_deleted: boolean;
}

export interface ProjectTaskApiProject {
  id: string;
  project_name: string;
  project_color: string;
  client_name: string;
  is_billable: boolean;
  is_active: boolean;
  tasks: ProjectTaskApiTask[];
}

export interface ProjectsApiResponse {
  status: number;
  message: string;
  data: ProjectTaskApiProject[];
}

/** Request body for POST /api/calendar/log-entries/ (Catalog §4.1) */
export interface CreateLogEntryRequest {
  project_id: string;
  task_id: string;
  start_time: string;
  end_time: string;
  is_billable: boolean;
  description?: string;
  mentioned_employees?: string[];
}

/** Request body for PUT /api/calendar/log-entries/{id}/ (Catalog §4.2) */
export type UpdateLogEntryRequest = CreateLogEntryRequest;

export interface CreateLogEntryData {
  id: string;
  description: string;
  start_time: string;
  end_time: string;
  duration: number;
  entry_type: string;
  is_billable: boolean;
  overlap_message?: string | null;
}

export interface CreateLogEntryApiResponse {
  status: number;
  message: string;
  data: CreateLogEntryData;
}
