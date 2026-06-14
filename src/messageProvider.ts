import * as vscode from 'vscode';
import * as http from 'http';
import * as https from 'https';

export class MessageProvider implements vscode.TreeDataProvider<MessageItem> {
  private _onDidChangeTreeData: vscode.EventEmitter<MessageItem | undefined | void> = new vscode.EventEmitter<MessageItem | undefined | void>();
  readonly onDidChangeTreeData: vscode.Event<MessageItem | undefined | void> = this._onDidChangeTreeData.event;

  constructor() {}

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: MessageItem): vscode.TreeItem {
    return element;
  }

  async getChildren(element?: MessageItem): Promise<MessageItem[]> {
    if (element) {
      return element.children || [];
    } else {
      return await this.fetchMessages();
    }
  }

  private async fetchMessages(): Promise<MessageItem[]> {
    const config = vscode.workspace.getConfiguration('smsToIde');
    const serverUrl = config.get<string>('serverUrl');
    const apiKey = config.get<string>('apiKey');

    if (!serverUrl) {
      vscode.window.showErrorMessage('SMS-to-IDE: Server URL is not configured.');
      return [];
    }

    try {
      const data = await this.makeRequest(serverUrl, apiKey || '');
      const messages = JSON.parse(data);
      return this.parseMessages(messages);
    } catch (err: any) {
      vscode.window.showErrorMessage(`SMS-to-IDE: Failed to fetch messages - ${err.message}`);
      return [];
    }
  }

  private parseMessages(messages: any[]): MessageItem[] {
    return messages.map(m => {
      const children = m.children && m.children.length > 0 ? this.parseMessages(m.children) : undefined;
      const collapsibleState = children ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.None;
      
      const label = `[${m.id}] - ${m.projectName}: ${m.body}`;
      
      return new MessageItem(
        label,
        m.body,
        collapsibleState,
        children
      );
    });
  }

  private makeRequest(url: string, apiKey: string): Promise<string> {
    return new Promise((resolve, reject) => {
      console.log(`[SMS-to-IDE Debug] Fetching from URL: ${url} | Header X-API-KEY: ${apiKey}`);
      const client = url.startsWith('https') ? https : http;
      const req = client.get(url, {
        headers: { 'X-API-KEY': apiKey }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            resolve(data);
          } else {
            reject(new Error(`Server returned status code ${res.statusCode}`));
          }
        });
      });

      req.on('error', (err) => {
        reject(err);
      });
    });
  }
}

export class MessageItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly body: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    public readonly children?: MessageItem[]
  ) {
    super(label, collapsibleState);
    this.tooltip = this.body;
    
    // Command when the item is clicked
    this.command = {
      command: 'smsToIde.copyToChat',
      title: 'Copy to Chat',
      arguments: [this]
    };
  }
}
