import type { MaskEditorDialog } from '../types';
import { MessageBroker } from './MessageBroker';

export class KeyboardManager {
  private keysDown: string[] = [];

  private maskEditor: MaskEditorDialog;
  private messageBroker: MessageBroker;

  // Bound functions, for use in addListeners and removeListeners
  private handleKeyDownBound = this.handleKeyDown.bind(this);
  private handleKeyUpBound = this.handleKeyUp.bind(this);
  private clearKeysBound = this.clearKeys.bind(this);

  constructor(maskEditor: MaskEditorDialog) {
    this.maskEditor = maskEditor;
    this.messageBroker = maskEditor.getMessageBroker();
    this.addPullTopics();
  }

  private addPullTopics() {
    // isKeyPressed
    this.messageBroker.createPullTopic('isKeyPressed', (key: string) =>
      Promise.resolve(this.isKeyDown(key))
    );
  }

  addListeners() {
    document.addEventListener('keydown', this.handleKeyDownBound, { capture: true });
    document.addEventListener('keyup', this.handleKeyUpBound, { capture: true });
    window.addEventListener('blur', this.clearKeysBound);
  }

  removeListeners() {
    document.removeEventListener('keydown', this.handleKeyDownBound, { capture: true });
    document.removeEventListener('keyup', this.handleKeyUpBound, { capture: true });
    window.removeEventListener('blur', this.clearKeysBound);
  }

  private clearKeys() {
    this.keysDown = [];
  }

  private handleKeyDown(event: KeyboardEvent) {
    if (!this.keysDown.includes(event.key)) {
      this.keysDown.push(event.key);
    }
    if ((event.ctrlKey || event.metaKey) && !event.altKey) {
      const key = event.key.toUpperCase();
      // Redo: Ctrl + Y, or Ctrl + Shift + Z
      if ((key === 'Y' && !event.shiftKey) || (key == 'Z' && event.shiftKey)) {
        this.messageBroker.publish('redo');
        event.stopPropagation();
        event.preventDefault();
      } else if (key === 'Z' && !event.shiftKey) {
        this.messageBroker.publish('undo');
        event.stopPropagation();
        event.preventDefault();
      }
    }
  }

  private handleKeyUp(event: KeyboardEvent) {
    this.keysDown = this.keysDown.filter(key => key !== event.key);
  }

  private isKeyDown(key: string) {
    return this.keysDown.includes(key);
  }
}
