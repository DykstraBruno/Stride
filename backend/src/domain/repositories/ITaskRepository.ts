import { Task, TaskPeriod, TaskStatus } from '../entities/Task'

export interface FindTasksFilter {
  userId: string | null
  period?: TaskPeriod
  status?: TaskStatus
  category?: string
  dateFrom?: Date
  dateTo?: Date
  isRecurring?: boolean
}

export interface ITaskRepository {
  findById(id: string, userId: string | null): Promise<Task | null>
  findAll(filter: FindTasksFilter): Promise<Task[]>
  findByPeriod(period: TaskPeriod, start: Date, end: Date, userId: string | null): Promise<Task[]>
  save(task: Task): Promise<Task>
  update(task: Task): Promise<Task>
  delete(id: string, userId: string | null): Promise<void>
  deleteByParentId(parentId: string, userId: string | null): Promise<void>
  /** LGPD Art. 18, VI — apaga todas as tarefas do titular. */
  deleteAllByUser(userId: string | null): Promise<number>
  existsById(id: string, userId: string | null): Promise<boolean>
}
