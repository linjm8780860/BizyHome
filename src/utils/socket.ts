export class WebSocketClient {
  private url: string;
  private protocols?: string | string[];
  private keepAliveInterval: number;
  private pingTimeout: number;
  private baseReconnectDelay: number;
  private maxReconnectDelay: number;
  private maxReconnectAttempts: number;
  private ws: WebSocket | null = null;
  private keepAliveTimer: number | NodeJS.Timeout | null = null;
  private pingTimeoutTimer: number | NodeJS.Timeout | null = null;
  private reconnectTimer: number | NodeJS.Timeout | null = null;
  private reconnectAttempts = 0;
  private manuallyClosed = false;
  private pongReceived = true;
  private isReconnecting = false;

  // 对外回调
  public onOpen: (event?: Event) => void = () => {};
  public onMessage: (msg: MessageEvent) => void = (message: MessageEvent) => {
    console.log('message:', message);
  };
  public onError: (event: Event) => void = (error: Event) => {
    console.log('WebSocket Error: ', error);
  };
  public onClose: (event?: CloseEvent) => void = () => {};
  public onReconnect: (event?: Event) => void = () => {};

  constructor(url: string, protocols?: string | string[]) {
    const host = `${process.env.NEXT_PUBLIC_API_URL}/w/v1`
      ?.replace('http://', '')
      .replace('https://', '');
    if (url.startsWith('ws://') || url.startsWith('wss://')) {
      this.url = url;
    } else {
      this.url = `${location.protocol == 'http:' ? 'wss' : 'wss'}://${host}${url}`;
    }

    this.protocols = protocols || [];
    this.keepAliveInterval = 10000;
    this.pingTimeout = 3000;
    this.baseReconnectDelay = 1000;
    this.maxReconnectDelay = 30000;
    this.maxReconnectAttempts = 10;
    // 立即建立连接
    this.connect();
  }

  // 创建并绑定 WebSocket 及其事件处理器
  private createWebSocket() {
    this.ws = this.protocols ? new WebSocket(this.url, this.protocols) : new WebSocket(this.url);

    this.ws.onopen = event => {
      const wasReconnecting = this.isReconnecting;
      this.reconnectAttempts = 0;
      this.clearReconnectTimer();
      this.pongReceived = true;
      this.startKeepAlive();
      this.onOpen(event);
      if (wasReconnecting) {
        this.isReconnecting = false;
        this.onReconnect(event);
      }
    };

    this.ws.onmessage = event => {
      if (typeof event.data === 'string' && event.data === 'pong') {
        this.handlePong();
        return;
      }

      if (typeof event.data === 'string' && event.data === '[DONE]') {
        this.stopKeepAlive();
        try {
          this.manuallyClosed = true;
          this.ws?.close(1000, 'done');
        } catch {}
        this.onClose();
        return;
      }

      this.onMessage(event);
    };

    this.ws.onerror = event => {
      this.onError(event);
    };

    this.ws.onclose = event => {
      this.stopKeepAlive();

      if (!this.ws) {
        return;
      }
      // 如果是主动关闭，重置不重连
      if (this.manuallyClosed || event.code === 1000) {
        this.manuallyClosed = false;
        this.onClose(event);
        return;
      }

      // 被动或异常关闭：上报并尝试重连
      this.onClose(event);
      this.scheduleReconnect();
    };
  }

  // 发起连接
  connect() {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    this.manuallyClosed = false;
    this.createWebSocket();
  }

  // 主动关闭，不触发重连
  close(code = 1000, reason = 'client_close') {
    this.manuallyClosed = true;
    this.clearReconnectTimer();
    this.stopKeepAlive();
    try {
      this.ws?.close(code, reason);
    } catch {}
    this.ws = null;
  }

  // 强制立即重连
  reconnectNow() {
    this.stopKeepAlive();
    try {
      this.ws?.close();
    } catch {}
    this.ws = null;
    this.manuallyClosed = false;
    this.scheduleReconnect(true);
  }

  // 心跳定时器
  private startKeepAlive() {
    if (this.keepAliveTimer) return;

    this.sendPing();

    this.keepAliveTimer = setInterval(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        this.stopKeepAlive();
        return;
      }
      this.sendPing();
    }, this.keepAliveInterval);
  }

  // 停止心跳
  private stopKeepAlive() {
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer as any);
      this.keepAliveTimer = null;
    }
    this.clearPingTimeout();
  }

  // 发送 ping
  private sendPing() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    this.pongReceived = false;
    this.ws.send('ping');

    this.clearPingTimeout();

    this.pingTimeoutTimer = setTimeout(() => {
      if (!this.pongReceived) {
        this.handleHeartbeatFailure();
      }
    }, this.pingTimeout);
  }

  // 收到 pong 的处理
  private handlePong() {
    this.pongReceived = true;
    this.clearPingTimeout();
  }

  private clearPingTimeout() {
    if (this.pingTimeoutTimer) {
      clearTimeout(this.pingTimeoutTimer as any);
      this.pingTimeoutTimer = null;
    }
  }

  // 心跳失败时的处理
  private handleHeartbeatFailure() {
    this.stopKeepAlive();

    const wsToClose = this.ws;
    this.ws = null;

    try {
      if (
        wsToClose &&
        (wsToClose.readyState === WebSocket.OPEN || wsToClose.readyState === WebSocket.CONNECTING)
      ) {
        wsToClose.close();
      }
    } catch {}

    this.manuallyClosed = false;
    this.scheduleReconnect();
  }

  // 重连
  private scheduleReconnect(forceImmediate = false) {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('WebSocket: 已达最大重连次数，停止重连。');
      return;
    }

    if (this.reconnectTimer) return;

    this.isReconnecting = true;
    this.reconnectAttempts++;
    // 指数退避
    const exp = Math.min(
      this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
      this.maxReconnectDelay
    );
    // 随机抖动
    const jitter = Math.floor(Math.random() * 1000);
    // 立即重连或延迟重连
    const delay = forceImmediate ? 0 : exp + jitter;

    console.log(`尝试重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private clearReconnectTimer() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer as any);
      this.reconnectTimer = null;
    }
  }
}
