import { Task, TaskPeriod, TaskStatus } from '../entities/Task'

export interface FindTasksFilter {
  userId: string
  period?: TaskPeriod
  status?: TaskStatus
  category?: string
  dateFrom?: Date
  dateTo?: Date
  isRecurring?: boolean
}

export interface ITaskRepository {
  findById(id: string, userId: string): Promise<Task | null>
  findAll(filter: FindTasksFilter): Promise<Task[]>
  findByPeriod(period: TaskPeriod, start: Date, end: Date, userId: string): Promise<Task[]>
  save(task: Task): Promise<Task>
  update(task: Task): Promise<Task>
  delete(id: string, userId: string): Promise<void>
  deleteByParentId(parentId: string, userId: string): Promise<void>
  /** LGPD Art. 18, VI — apaga todas as tarefas do titular. */
  deleteAllByUser(userId: string): Promise<number>
  existsById(id: string, userId: string): Promise<boolean>
}
