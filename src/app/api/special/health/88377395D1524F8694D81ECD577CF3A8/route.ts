import { NextResponse } from 'next/server';
import { sharedHealthState } from '../shared-state';

// 健康检查服务类
class HealthCheckService {
  constructor() {}

  // 翻转服务状态
  toggle() {
    sharedHealthState.toggleTurnOnFlag();
    return NextResponse.json({}, { status: 200 });
  }
}

const healthCheckService = new HealthCheckService();

// POST 请求 - 翻转服务状态
export async function PUT() {
  return healthCheckService.toggle();
}
export async function POST() {
  return healthCheckService.toggle();
}
