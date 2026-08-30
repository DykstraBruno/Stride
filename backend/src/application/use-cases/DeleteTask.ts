import { ITaskRepository } from '../../domain/repositories/ITaskRepository'

export class DeleteTask {
  constructor(private readonly taskRepository: ITaskRepository) {}

  async execute(taskId: string, userId: string | null): Promise<void> {
    const task = await this.taskRepository.findById(taskId, userId)
    if (!task) throw new Error(`Task not found: ${taskId}`)

    // If this is a recurring template, remove all its pending instances too
    if (task.isRecurring) {
      await this.taskRepository.deleteByParentId(taskId, userId)
    }

    await this.taskRepository.delete(taskId, userId)
  }
}
