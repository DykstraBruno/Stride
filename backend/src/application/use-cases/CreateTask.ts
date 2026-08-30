import { Task, TaskPeriod, TaskPriority, TaskCategory, RecurringConfig } from '../../domain/entities/Task'
import { ITaskRepository } from '../../domain/repositories/ITaskRepository'
import { GenerateRecurringInstances } from './GenerateRecurringInstances'

export interface CreateTaskInput {
  userId: string | null
  title: string
  description?: string
  period: TaskPeriod
  priority: TaskPriority
  timeLimitMinutes: number
  scheduledAt?: Date
  dueDate?: Date
  category: TaskCategory
  isRecurring?: boolean
  recurringConfig?: RecurringConfig
  tags?: string[]
}

export class CreateTask {
  constructor(private readonly taskRepository: ITaskRepository) {}

  async execute(input: CreateTaskInput): Promise<Task> {
    const base = input.scheduledAt ?? new Date()
    const dueDate = input.dueDate ?? new Date(base.getTime() + input.timeLimitMinutes * 60_000)

    const task = new Task({
      userId: input.userId,
      title: input.title,
      description: input.description,
      period: input.period,
      priority: input.priority,
      timeLimitMinutes: input.timeLimitMinutes,
      scheduledAt: input.scheduledAt,
      dueDate,
      category: input.category,
      isRecurring: input.isRecurring,
      recurringConfig: input.recurringConfig,
      tags: input.tags,
    })

    const saved = await this.taskRepository.save(task)

    if (saved.isRecurring) {
      await new GenerateRecurringInstances(this.taskRepository).execute(saved)
    }

    return saved
  }
}
