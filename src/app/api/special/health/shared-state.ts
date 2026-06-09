// 共享状态管理模块
class SharedHealthState {
  private static instance: SharedHealthState;
  private turnOnFlag: boolean = true;

  private constructor() {}

  // 单例模式确保状态唯一
  public static getInstance(): SharedHealthState {
    if (!SharedHealthState.instance) {
      SharedHealthState.instance = new SharedHealthState();
    }
    return SharedHealthState.instance;
  }

  // 获取当前状态
  public getTurnOnFlag(): boolean {
    return this.turnOnFlag;
  }

  // 设置状态
  public setTurnOnFlag(value: boolean): void {
    this.turnOnFlag = value;
  }

  // 切换状态
  public toggleTurnOnFlag() {
    this.turnOnFlag = !this.turnOnFlag;
  }
}

// 导出单例实例
export const sharedHealthState = SharedHealthState.getInstance();
