import { Task, TaskPeriod, TaskPriority, TaskCategory, RecurringConfig } from '../../domain/entities/Task'
import { ITaskRepository } from '../../domain/repositories/ITaskRepository'
import { GenerateRecurringInstances } from './GenerateRecurringInstances'

export interface UpdateTaskInput {
  title?: string
  description?: string
  period?: TaskPeriod
  priority?: TaskPriority
  timeLimitMinutes?: number
  scheduledAt?: Date
  dueDate?: Date
  category?: TaskCategory
  isRecurring?: boolean
  recurringConfig?: RecurringConfig
  tags?: string[]
}

export class UpdateTask {
  constructor(private readonly taskRepository: ITaskRepository) {}

  async execute(taskId: string, userId: string | null, input: UpdateTaskInput): Promise<Task> {
    const task = await this.taskRepository.findById(taskId, userId)
    if (!task) throw new Error(`Task not found: ${taskId}`)

    if (input.title !== undefined) {
      // Delegate validation back to the entity
      const tempTask = new Task({ ...task.toPlainObject(), title: input.title })
      task.title = tempTask.title
    }
    if (input.description !== undefined) task.description = input.description
    if (input.period !== undefined) task.period = input.period
    if (input.priority !== undefined) task.priority = input.priority
    if (input.timeLimitMinutes !== undefined) task.timeLimitMinutes = input.timeLimitMinutes
    if (input.scheduledAt !== undefined) task.scheduledAt = input.scheduledAt
    if (input.dueDate !== undefined) {
      task.dueDate = input.dueDate
    } else if (input.scheduledAt !== undefined || input.timeLimitMinutes !== undefined) {
      // Recalculate dueDate when scheduling info changes without an explicit dueDate
      const base = task.scheduledAt ?? new Date()
      task.dueDate = new Date(base.getTime() + task.timeLimitMinutes * 60_000)
    }
    if (input.category !== undefined) task.category = input.category
    if (input.isRecurring !== undefined) task.isRecurring = input.isRecurring
    if (input.recurringConfig !== undefined) task.recurringConfig = input.recurringConfig
    if (input.tags !== undefined) task.tags = input.tags

    task.updatedAt = new Date()

    const updated = await this.taskRepository.update(task)

    // Regenerate instances if this is a recurring template and config changed
    if (updated.isRecurring &&
        (input.recurringConfig !== undefined ||
         input.scheduledAt !== undefined ||
         input.timeLimitMinutes !== undefined)) {
      await new GenerateRecurringInstances(this.taskRepository).execute(updated)
    }

    return updated
  }
}
