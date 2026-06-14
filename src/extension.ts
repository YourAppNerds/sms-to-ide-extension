import * as vscode from 'vscode';
import { MessageProvider, MessageItem } from './messageProvider';

export function activate(context: vscode.ExtensionContext) {
	console.log('Congratulations, your extension "sms-to-ide" is now active!');

	const messageProvider = new MessageProvider();
	vscode.window.registerTreeDataProvider('smsToIdeView', messageProvider);

	const refreshCommand = vscode.commands.registerCommand('smsToIde.refreshEntry', () => {
		messageProvider.refresh();
	});

	const copyCommand = vscode.commands.registerCommand('smsToIde.copyToChat', (item: MessageItem) => {
		if (item && item.body) {
			vscode.env.clipboard.writeText(item.body);
			vscode.window.showInformationMessage('Message copied to clipboard!');
		}
	});

	context.subscriptions.push(refreshCommand, copyCommand);
}

export function deactivate() {}

