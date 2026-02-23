import { type FC, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@/components/common/ui';
import { useGetProjectsQuery, useCreateLogEntryMutation, useUpdateLogEntryMutation } from '@/store/api/calendarApi';
import type { ProjectTaskApiProject, ProjectTaskApiTask } from '@/services/api/types';
import {
  toDateInputValue,
  toTimeInputValue,
  durationHours,
  endTimeFromDuration,
  toISOString,
} from '@/utils/dateTimeUtils';

const DESCRIPTION_MAX_LENGTH = 150;

const timeEntrySchema = z
  .object({
    project_id: z.string().min(1, 'Project is required'),
    task_id: z.string().min(1, 'Task is required'),
    date: z.string().min(1, 'Date is required'),
    start_time: z.string().min(1, 'Start time is required'),
    end_time: z.string().min(1, 'End time is required'),
    total_hours: z.number().min(0).optional(),
    description: z.string().max(DESCRIPTION_MAX_LENGTH).default(''),
    is_billable: z.boolean().default(false),
  })
  .refine(
    (data) => {
      if (!data.date || !data.start_time || !data.end_time) return true;
      const start = new Date(`${data.date}T${data.start_time}:00.000Z`).getTime();
      const end = new Date(`${data.date}T${data.end_time}:00.000Z`).getTime();
      return end > start;
    },
    { message: 'End time cannot be before start time', path: ['end_time'] }
  );

type TimeEntryFormValues = z.infer<typeof timeEntrySchema>;

export interface TimeEntryFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'add' | 'edit';
  /** When editing, the existing entry id and initial values */
  editEntry?: {
    id: string;
    project_id: string;
    task_id: string;
    start_time: string;
    end_time: string;
    description: string;
    is_billable: boolean;
  };
  onSuccess?: () => void;
}

export const TimeEntryFormModal: FC<TimeEntryFormModalProps> = ({
  open,
  onOpenChange,
  mode,
  editEntry,
  onSuccess,
}) => {
  const { data: projects = [], isLoading: projectsLoading } = useGetProjectsQuery(undefined, {
    skip: !open,
  });
  const [createLogEntry, { isLoading: createLoading }] = useCreateLogEntryMutation();
  const [updateLogEntry, { isLoading: updateLoading }] = useUpdateLogEntryMutation();

  const isSubmitLoading = createLoading || updateLoading;

  const defaultDate = '';
  const defaultStart = '';
  const defaultEnd = '';

  const form = useForm<TimeEntryFormValues>({
    resolver: zodResolver(timeEntrySchema),
    defaultValues: {
      project_id: '',
      task_id: '',
      date: defaultDate,
      start_time: defaultStart,
      end_time: defaultEnd,
      description: '',
      is_billable: false,
    },
  });

  const projectId = form.watch('project_id');
  const date = form.watch('date');
  const startTime = form.watch('start_time');
  const endTime = form.watch('end_time');

  const selectedProject = projects.find((p) => p.id === projectId);
  const tasks: ProjectTaskApiTask[] = selectedProject?.tasks?.filter((t) => !t.is_deleted) ?? [];

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && editEntry) {
      const start = new Date(editEntry.start_time);
      const end = new Date(editEntry.end_time);
      form.reset({
        project_id: editEntry.project_id,
        task_id: editEntry.task_id,
        date: toDateInputValue(start),
        start_time: toTimeInputValue(start),
        end_time: toTimeInputValue(end),
        description: editEntry.description ?? '',
        is_billable: editEntry.is_billable,
      });
    } else {
      form.reset({
        project_id: '',
        task_id: '',
        date: defaultDate,
        start_time: defaultStart,
        end_time: defaultEnd,
        description: '',
        is_billable: false,
      });
    }
  }, [open, mode, editEntry, form]);

  useEffect(() => {
    if (!date || !startTime || !endTime) return;
    const start = new Date(`${date}T${startTime}:00.000Z`);
    const end = new Date(`${date}T${endTime}:00.000Z`);
    if (end <= start) return;
    const hours = durationHours(start, end);
    form.setValue('total_hours', Math.round(hours * 100) / 100);
  }, [date, startTime, endTime, form]);

  const handleTotalHoursChange = (value: string) => {
    const num = parseFloat(value);
    if (Number.isNaN(num) || num < 0 || !date || !startTime) return;
    const end = endTimeFromDuration(date, startTime, num);
    form.setValue('end_time', toTimeInputValue(end));
    form.setValue('total_hours', num);
  };

  const handleCancel = () => {
    form.reset();
    onOpenChange(false);
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    const startISO = toISOString(values.date, values.start_time);
    const endISO = toISOString(values.date, values.end_time);
    try {
      if (mode === 'edit' && editEntry) {
        await updateLogEntry({
          id: editEntry.id,
          body: {
            project_id: values.project_id,
            task_id: values.task_id,
            start_time: startISO,
            end_time: endISO,
            is_billable: values.is_billable,
            description: values.description ?? '',
            mentioned_employees: [],
          },
        }).unwrap();
      } else {
        await createLogEntry({
          project_id: values.project_id,
          task_id: values.task_id,
          start_time: startISO,
          end_time: endISO,
          is_billable: values.is_billable,
          description: values.description ?? '',
          mentioned_employees: [],
        }).unwrap();
      }
      form.reset();
      onOpenChange(false);
      onSuccess?.();
    } catch (_err) {
      form.setError('root', { message: 'Failed to save. Please try again.' });
    }
  });

  const title = mode === 'edit' ? 'Edit Time Entry' : 'Add Time Entry';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={title} onPointerDownOutside={handleCancel}>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="project">Project</Label>
            <Select
              value={projectId}
              onValueChange={(v) => {
                form.setValue('project_id', v);
                form.setValue('task_id', '');
              }}
              disabled={projectsLoading}
            >
              <SelectTrigger id="project" className="w-full">
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((p: ProjectTaskApiProject) => (
                  <SelectItem key={p.id} value={p.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: p.project_color }}
                      />
                      {p.project_name}
                      {p.client_name ? ` (${p.client_name})` : ''}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="task">Task</Label>
            <Select
              value={form.watch('task_id')}
              onValueChange={(v) => form.setValue('task_id', v)}
              disabled={!projectId || tasks.length === 0}
            >
              <SelectTrigger id="task" className="w-full">
                <SelectValue placeholder="Select task" />
              </SelectTrigger>
              <SelectContent>
                {tasks.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.task_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                {...form.register('date')}
              />
              {form.formState.errors.date && (
                <p className="text-t12_body_4 text-text-alerts-error">
                  {form.formState.errors.date.message}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="start_time">Start time</Label>
              <Input
                id="start_time"
                type="time"
                {...form.register('start_time')}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="end_time">End time</Label>
              <Input
                id="end_time"
                type="time"
                {...form.register('end_time')}
              />
              {form.formState.errors.end_time && (
                <p className="text-t12_body_4 text-text-alerts-error">
                  {form.formState.errors.end_time.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="total_hours">Total hours</Label>
            <Input
              id="total_hours"
              type="number"
              step="0.25"
              min={0}
              value={form.watch('total_hours') ?? ''}
              onChange={(e) => handleTotalHoursChange(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              className="flex min-h-20 w-full rounded-md border border-border-primary bg-background-primary px-3 py-2 text-t10_body_2 shadow-elevation100 placeholder:text-text-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusRing-primary focus-visible:ring-offset-2 disabled:opacity-50"
              maxLength={DESCRIPTION_MAX_LENGTH}
              {...form.register('description')}
            />
            <p className="text-t14_caption text-text-tertiary">
              {(form.watch('description')?.length ?? 0)} / {DESCRIPTION_MAX_LENGTH}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="billable"
              checked={form.watch('is_billable')}
              onCheckedChange={(v) => form.setValue('is_billable', v)}
            />
            <Label htmlFor="billable">Billable</Label>
          </div>

          {form.formState.errors.root && (
            <p className="text-t12_body_4 text-text-alerts-error">
              {form.formState.errors.root.message}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitLoading}>
              {isSubmitLoading ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
