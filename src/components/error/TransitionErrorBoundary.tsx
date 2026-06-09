'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import ErrorPageContent from './ErrorPageContent';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * 页面崩溃错误边界
 */
export class TransitionErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  /**
   * 判断是否是会导致页面崩溃的 DOM 操作错误
   */
  private static isDOMOperationError(error: Error, errorInfo: ErrorInfo): boolean {
    const { name = '', message = '', stack = '' } = error;
    const componentStack = errorInfo.componentStack || '';
    const errorMessage = message.toLowerCase();
    const errorStack = stack.toLowerCase();
    const errorName = name || '';

    // 会导致页面崩溃的 DOM 操作错误关键词
    const CRITICAL_DOM_KEYWORDS = [
      // DOM 节点操作失败（会导致渲染中断）
      'removechild',
      'not a child',
      'node to be removed',
      'removechildfromcontainer',
      'insertincontainerbefore',
      'child of this node',
      // DOM 结构错误（会导致组件树破坏）
      'hierarchyrequesterror',
      'wrongdocumenterror',
      'invalidstateerror',
      // React 渲染过程中的严重错误
      'commitmutation',
      'commitdeletion',
      'hydration',
      'hydrate',
    ];

    // 检查错误名称
    const isCriticalErrorName =
      errorName === 'NotFoundError' ||
      errorName === 'HierarchyRequestError' ||
      errorName === 'InvalidStateError' ||
      errorName === 'WrongDocumentError';

    // 检查错误消息和堆栈中是否包含关键错误
    const hasCriticalKeyword = CRITICAL_DOM_KEYWORDS.some(
      keyword =>
        errorMessage.includes(keyword) ||
        errorStack.includes(keyword) ||
        componentStack.toLowerCase().includes(keyword)
    );

    // 检查是否是 React DOM 渲染过程中的严重错误
    const isReactRenderError =
      (errorStack.includes('react-dom') || errorStack.includes('react-reconciler')) &&
      (errorMessage.includes('failed to execute') ||
        errorMessage.includes('not found') ||
        errorMessage.includes('invalid'));

    return (isCriticalErrorName && hasCriticalKeyword) || isReactRenderError;
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const isDOMError = TransitionErrorBoundary.isDOMOperationError(error, errorInfo);

    if (isDOMError) {
      this.setState({ hasError: true, error, errorInfo });
    } else {
      // 不是目标错误，直接抛出，让错误真的向上传播
      throw error;
    }
  }

  render() {
    if (this.state.hasError && this.state.error) {
      // 如果提供了自定义 fallback，使用它
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // 否则使用统一的错误页面组件
      return (
        <ErrorPageContent
          error={this.state.error}
          errorMessage="页面渲染时发生了冲突，这通常由浏览器翻译功能或插件导致。建议关闭浏览器翻译功能或禁用相关插件后刷新页面重试"
        />
      );
    }

    return this.props.children;
  }
}
