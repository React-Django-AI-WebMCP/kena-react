import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '@/constants';
import type {
  ProjectsApiResponse,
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
  }),
});

export const {
  useGetProjectsQuery,
  useCreateLogEntryMutation,
  useUpdateLogEntryMutation,
} = calendarApi;
