import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '@/constants';
import type {
  ProjectsApiResponse,
  LogEntriesWrappedResponse,
  WeekBubbleApiResponse,
  CreateLogEntryRequest,
  UpdateLogEntryRequest,
  CreateLogEntryApiResponse,
} from '@/services/api/types';

export const calendarApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getProjects: build.query<ProjectsApiResponse['data'], void>({
      query: () => API_ENDPOINTS.CALENDAR_PROJECTS,
      transformResponse: (response: ProjectsApiResponse) => response.data,
    }),
    getLogEntries: build.query<LogEntriesWrappedResponse['data'], string>({
      query: (date) => ({
        url: API_ENDPOINTS.CALENDAR_LOG_ENTRIES,
        params: { date },
      }),
      transformResponse: (response: LogEntriesWrappedResponse) => response.data,
    }),
    getWeekBubble: build.query<WeekBubbleApiResponse['data'], string>({
      query: (date) => ({
        url: API_ENDPOINTS.CALENDAR_WEEK_BUBBLE + '/',
        params: { date },
      }),
      transformResponse: (response: WeekBubbleApiResponse) => response.data,
    }),
    createLogEntry: build.mutation<CreateLogEntryApiResponse['data'], CreateLogEntryRequest>({
      query: (body) => ({
        url: API_ENDPOINTS.CALENDAR_LOG_ENTRIES + '/',
        method: 'POST',
        body,
      }),
      transformResponse: (response: CreateLogEntryApiResponse) => response.data,
    }),
    updateLogEntry: build.mutation<
      CreateLogEntryApiResponse['data'],
      { id: string; body: UpdateLogEntryRequest }
    >({
      query: ({ id, body }) => ({
        url: `${API_ENDPOINTS.CALENDAR_LOG_ENTRIES}/${id}/`,
        method: 'PUT',
        body,
      }),
      transformResponse: (response: CreateLogEntryApiResponse) => response.data,
    }),
    deleteLogEntry: build.mutation<void, string>({
      query: (id) => ({
        url: `${API_ENDPOINTS.CALENDAR_LOG_ENTRIES}/${id}/`,
        method: 'DELETE',
      }),
    }),
  }),
});

export const {
  useGetProjectsQuery,
  useGetLogEntriesQuery,
  useGetWeekBubbleQuery,
  useCreateLogEntryMutation,
  useUpdateLogEntryMutation,
  useDeleteLogEntryMutation,
} = calendarApi;
