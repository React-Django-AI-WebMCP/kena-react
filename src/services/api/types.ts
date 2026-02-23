/**
 * Calendar API types from API Mock Data Catalog. No invention.
 */

/* ----- GET /api/calendar/log-entries?date= (Catalog §3.3) ----- */

export interface LogEntryTaskApi {
  id: string;
  name: string;
}

export interface LogEntryItemApi {
  id: string;
  description: string;
  start_time: string;
  end_time: string;
  time_entry_id: string;
  overlap_message: string | null;
  is_billable: boolean;
  task: LogEntryTaskApi;
}

export interface LogEntriesProjectApi {
  id: string;
  name: string;
  client_name: string;
  icon_color: string;
  background_color: string;
  is_billable: boolean;
  tasks: LogEntryTaskApi[];
  total_minutes: number;
  total_hours: number;
  log_entries: LogEntryItemApi[];
}

export interface LogEntriesDayApi {
  day: string;
  total_minutes: number;
  total_hours: number;
  overlap_message: string | null;
  projects: LogEntriesProjectApi[];
}

export interface LogEntriesDataApi {
  week_total_hours: number;
  days: LogEntriesDayApi[];
}

export interface LogEntriesWrappedResponse {
  status: number;
  message: string;
  data: LogEntriesDataApi;
}

/* ----- GET /api/calendar/week-bubble?date= (Catalog §3.1) ----- */

export interface WeekBubbleDayApi {
  day: string;
  date: string;
  variant: 'default' | 'today' | 'finished' | 'inProgress' | 'unfinished' | 'holiday';
  daily_clocked_hours: number;
}

export interface WeekBubbleDataApi {
  week_day_data: WeekBubbleDayApi[];
  total_clocked_hours: number;
  employee_id: string;
}

export interface WeekBubbleApiResponse {
  status: number;
  message: string;
  data: WeekBubbleDataApi;
}

/* ----- GET /api/calendar/projects (Catalog §3.2) ----- */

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
