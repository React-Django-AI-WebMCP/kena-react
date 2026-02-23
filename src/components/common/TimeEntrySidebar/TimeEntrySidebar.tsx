import { type FC, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
  SheetClose,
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
import {
  useGetProjectsQuery,
  useCreateLogEntryMutation,
  useUpdateLogEntryMutation,
  useDeleteLogEntryMutation,
} from '@/store/api/calendarApi';
import type {
  ProjectTaskApiProject,
  ProjectTaskApiTask,
  CreateLogEntryData,
} from '@/services/api/types';
import {
  toDateInputValue,
  toTimeInputValue,
  toISOString,
} from '@/utils/dateTimeUtils';
import { MOCK_EMPLOYEES } from '@/constants/employees';
import { cn } from '@/lib/utils';

const DESCRIPTION_MAX_LENGTH = 150;

const timeEntrySchema = z
  .object({
    project_id: z.string().min(1, 'Project is required'),
    task_id: z.string().min(1, 'Task is required'),
    date: z.string().min(1, 'Date is required'),
    start_time: z.string().min(1, 'Start time is required'),
    end_time: z.string().min(1, 'End time is required'),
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

export interface TimeEntrySidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'add' | 'edit';
  editEntry?: {
    id: string;
    project_id: string;
    task_id: string;
    start_time: string;
    end_time: string;
    description: string;
    is_billable: boolean;
  };
  /** When set with mode="add", form is prefilled (e.g. for Duplicate). */
  duplicateFrom?: {
    project_id: string;
    task_id: string;
    start_time: string;
    end_time: string;
    description: string;
    is_billable: boolean;
  };
  onSuccess?: () => void;
}

export const TimeEntrySidebar: FC<TimeEntrySidebarProps> = ({
  open,
  onOpenChange,
  mode,
  editEntry,
  duplicateFrom,
  onSuccess,
}) => {
  const [view, setView] = useState<'form' | 'details'>('form');
  const [createdEntry, setCreatedEntry] = useState<CreateLogEntryData | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [mentionedEmployeeIds, setMentionedEmployeeIds] = useState<string[]>([]);
  /** When user clicks "Edit entry" from details view we set this to perform update on submit */
  const [editingFromDetails, setEditingFromDetails] = useState<{
    id: string;
    project_id: string;
    task_id: string;
    start_time: string;
    end_time: string;
    description: string;
    is_billable: boolean;
  } | null>(null);

  const { data: projects = [], isLoading: projectsLoading } = useGetProjectsQuery(undefined, {
    skip: !open,
  });
  const [createLogEntry, { isLoading: createLoading }] = useCreateLogEntryMutation();
  const [updateLogEntry, { isLoading: updateLoading }] = useUpdateLogEntryMutation();
  const [deleteLogEntry, { isLoading: deleteLoading }] = useDeleteLogEntryMutation();

  const isSubmitLoading = createLoading || updateLoading;

  const form = useForm<TimeEntryFormValues>({
    resolver: zodResolver(timeEntrySchema),
    defaultValues: {
      project_id: '',
      task_id: '',
      date: '',
      start_time: '',
      end_time: '',
      description: '',
      is_billable: false,
    },
  });

  const projectId = form.watch('project_id');
  const selectedProject = projects.find((p) => p.id === projectId);
  const tasks: ProjectTaskApiTask[] =
    selectedProject?.tasks?.filter((t) => !t.is_deleted) ?? [];

  const formValid =
    form.watch('project_id') &&
    form.watch('task_id') &&
    form.watch('date') &&
    form.watch('start_time') &&
    form.watch('end_time') &&
    !form.formState.errors.end_time;

  useEffect(() => {
    if (!open) return;
    setView('form');
    setCreatedEntry(null);
    setMentionedEmployeeIds([]);
    setEditingFromDetails(null);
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
    } else if (mode === 'add' && duplicateFrom) {
      const start = new Date(duplicateFrom.start_time);
      form.reset({
        project_id: duplicateFrom.project_id,
        task_id: duplicateFrom.task_id,
        date: toDateInputValue(start),
        start_time: toTimeInputValue(start),
        end_time: toTimeInputValue(new Date(duplicateFrom.end_time)),
        description: duplicateFrom.description ?? '',
        is_billable: duplicateFrom.is_billable,
      });
    } else {
      form.reset({
        project_id: '',
        task_id: '',
        date: '',
        start_time: '',
        end_time: '',
        description: '',
        is_billable: false,
      });
    }
  }, [open, mode, editEntry, duplicateFrom, form]);

  const handleCancel = () => {
    form.reset();
    setMentionedEmployeeIds([]);
    onOpenChange(false);
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    const startISO = toISOString(values.date, values.start_time);
    const endISO = toISOString(values.date, values.end_time);
    const isEdit = (mode === 'edit' && editEntry) || editingFromDetails;
    const entryId = editingFromDetails?.id ?? editEntry?.id;
    try {
      if (isEdit && entryId) {
        await updateLogEntry({
          id: entryId,
          body: {
            project_id: values.project_id,
            task_id: values.task_id,
            start_time: startISO,
            end_time: endISO,
            is_billable: values.is_billable,
            description: values.description ?? '',
            mentioned_employees: mentionedEmployeeIds,
          },
        }).unwrap();
        toast.success('Time entry updated successfully');
        setEditingFromDetails(null);
        onOpenChange(false);
        onSuccess?.();
      } else {
        const data = await createLogEntry({
          project_id: values.project_id,
          task_id: values.task_id,
          start_time: startISO,
          end_time: endISO,
          is_billable: values.is_billable,
          description: values.description ?? '',
          mentioned_employees: mentionedEmployeeIds,
        }).unwrap();
        setCreatedEntry(data);
        setView('details');
        toast.success('Time entry added successfully');
        onSuccess?.();
      }
    } catch (_err) {
      form.setError('root', { message: 'Failed to save. Please try again.' });
    }
  });

  const handleEditEntry = () => {
    if (!createdEntry) return;
    const start = new Date(createdEntry.start_time);
    const end = new Date(createdEntry.end_time);
    const projectId = (createdEntry as unknown as { project?: { id: string } }).project?.id ?? '';
    const taskId = (createdEntry as unknown as { task?: { id: string } }).task?.id ?? '';
    const attendees = (createdEntry as unknown as { attendees?: { id: string }[] })?.attendees ?? [];
    setMentionedEmployeeIds(attendees.map((a) => a.id));
    setEditingFromDetails({
      id: createdEntry.id,
      project_id: projectId,
      task_id: taskId,
      start_time: createdEntry.start_time,
      end_time: createdEntry.end_time,
      description: createdEntry.description ?? '',
      is_billable: createdEntry.is_billable,
    });
    form.reset({
      project_id: projectId,
      task_id: taskId,
      date: toDateInputValue(start),
      start_time: toTimeInputValue(start),
      end_time: toTimeInputValue(end),
      description: createdEntry.description ?? '',
      is_billable: createdEntry.is_billable,
    });
    setView('form');
  };

  const handleDeleteClick = () => {
    if (createdEntry) setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!createdEntry) return;
    setDeleteConfirmOpen(false);
    deleteLogEntry(createdEntry.id)
      .unwrap()
      .then(() => {
        toast.success('Time entry deleted successfully');
        onOpenChange(false);
        onSuccess?.();
      })
      .catch(() => toast.error('Failed to delete time entry'));
  };

  const addMentionedEmployee = (id: string) => {
    if (!mentionedEmployeeIds.includes(id)) {
      setMentionedEmployeeIds([...mentionedEmployeeIds, id]);
    }
  };

  const removeMentionedEmployee = (id: string) => {
    setMentionedEmployeeIds(mentionedEmployeeIds.filter((e) => e !== id));
  };

  return (
    <>
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col p-0">
        <SheetHeader className="flex flex-row items-center justify-between border-b border-border-primary px-6 py-4">
          <SheetTitle>Time Tracking</SheetTitle>
          <div className="flex gap-2">
            {view === 'form' && (
              <>
                <span className="text-t10_body_2 text-text-secondary">Create Entry</span>
                <SheetClose asChild>
                  <Button type="button" variant="ghost" size="sm" onClick={handleCancel}>
                    Cancel
                  </Button>
                </SheetClose>
              </>
            )}
            {view === 'details' && (
              <SheetClose asChild>
                <Button type="button" variant="ghost" size="sm" onClick={handleCancel}>
                  Close
                </Button>
              </SheetClose>
            )}
          </div>
        </SheetHeader>

        <SheetBody>
          {view === 'form' && (
            <form
              id="time-entry-form"
              onSubmit={handleSubmit}
              className="flex flex-col gap-4"
            >
              <div className="grid gap-2">
                <Label htmlFor="date">Date</Label>
                <Input id="date" type="date" {...form.register('date')} />
                {form.formState.errors.date && (
                  <p className="text-t12_body_4 text-text-alerts-error">
                    {form.formState.errors.date.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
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

              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <textarea
                  id="description"
                  className={cn(
                    'flex min-h-20 w-full rounded-md border border-border-primary bg-background-primary px-3 py-2 text-t10_body_2 shadow-elevation100 placeholder:text-text-tertiary',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusRing-primary focus-visible:ring-offset-2 disabled:opacity-50'
                  )}
                  maxLength={DESCRIPTION_MAX_LENGTH}
                  {...form.register('description')}
                />
                <p className="text-t14_caption text-text-tertiary">
                  {(form.watch('description')?.length ?? 0)} / {DESCRIPTION_MAX_LENGTH}
                </p>
              </div>

              <div className="grid gap-2">
                <Label>Mentioned Employees</Label>
                <Select
                  key={`mention-${mentionedEmployeeIds.join(',')}`}
                  onValueChange={addMentionedEmployee}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Search and add employees" />
                  </SelectTrigger>
                  <SelectContent>
                    {MOCK_EMPLOYEES.filter(
                      (e) => !mentionedEmployeeIds.includes(e.id)
                    ).map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.name}
                      </SelectItem>
                    ))}
                    {MOCK_EMPLOYEES.filter((e) =>
                      mentionedEmployeeIds.includes(e.id)
                    ).length === MOCK_EMPLOYEES.length && (
                      <div className="px-2 py-1.5 text-t12_body_4 text-text-tertiary">
                        All selected
                      </div>
                    )}
                  </SelectContent>
                </Select>
                {mentionedEmployeeIds.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {mentionedEmployeeIds.map((id) => {
                      const emp = MOCK_EMPLOYEES.find((e) => e.id === id);
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 rounded-md bg-background-tertiary px-2 py-0.5 text-t12_body_4"
                        >
                          {emp?.name ?? id}
                          <button
                            type="button"
                            onClick={() => removeMentionedEmployee(id)}
                            className="hover:text-text-alerts-error"
                            aria-label={`Remove ${emp?.name ?? id}`}
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id="billable"
                  checked={form.watch('is_billable')}
                  onCheckedChange={(v) => form.setValue('is_billable', v)}
                />
                <Label htmlFor="billable">Is Billable</Label>
              </div>

              {form.formState.errors.root && (
                <p className="text-t12_body_4 text-text-alerts-error">
                  {form.formState.errors.root.message}
                </p>
              )}
            </form>
          )}

          {view === 'details' && createdEntry && (
            <div className="flex flex-col gap-4">
              <dl className="grid gap-2 text-t10_body_2">
                <div>
                  <dt className="text-text-tertiary">Project</dt>
                  <dd className="text-text-primary">
                    {(createdEntry as unknown as { project?: { name: string; client_name?: string } })
                      ?.project?.name ?? ''}
                    {(createdEntry as unknown as { project?: { client_name?: string } })
                      ?.project?.client_name && (
                      <span>
                        {' '}
                        (
                        {(createdEntry as unknown as { project?: { client_name?: string } })
                          ?.project?.client_name}
                        )
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">Task</dt>
                  <dd className="text-text-primary">
                    {(createdEntry as unknown as { task?: { name: string } })?.task?.name ?? '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">Date</dt>
                  <dd className="text-text-primary">
                    {format(new Date(createdEntry.start_time), 'd MMM yyyy')}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">Start–End time</dt>
                  <dd className="text-text-primary">
                    {format(new Date(createdEntry.start_time), 'h:mm a')} –{' '}
                    {format(new Date(createdEntry.end_time), 'h:mm a')}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">Duration</dt>
                  <dd className="text-text-primary">
                    {createdEntry.duration >= 60
                      ? `${Math.floor(createdEntry.duration / 60)}h`
                      : `${createdEntry.duration}m`}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">Description</dt>
                  <dd className="text-text-primary">
                    {createdEntry.description || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">Mentioned Employees</dt>
                  <dd className="text-text-primary">
                    {(createdEntry as unknown as { attendees?: { name: string }[] })?.attendees
                      ?.map((a) => a.name)
                      .join(', ') ?? '—'}
                  </dd>
                </div>
              </dl>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={handleEditEntry}>
                  Edit entry
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDeleteClick}
                  disabled={deleteLoading}
                >
                  Delete entry
                </Button>
              </div>
            </div>
          )}
        </SheetBody>

        {view === 'form' && (
          <SheetFooter>
            <Button
              type="submit"
              form="time-entry-form"
              disabled={!formValid || isSubmitLoading}
            >
              {isSubmitLoading
                ? 'Saving…'
                : (mode === 'edit' && editEntry) || editingFromDetails
                  ? 'Update entry'
                  : 'Add an entry'}
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>

    <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
      <DialogContent title="Confirm deletion">
        <p className="text-t10_body_2 text-text-secondary">
          Are you sure you want to delete this time entry?
        </p>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setDeleteConfirmOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDeleteConfirm}
            disabled={deleteLoading}
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>
  );
};
