
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');

function activate(context) {
    vscode.window.showInformationMessage(context.globalStorageUri.fsPath);
    const saveCommand = vscode.commands.registerCommand(
        'codesaver.saveSnippet',
        async function () {
            const editor = vscode.window.activeTextEditor;

            if (!editor) {
                vscode.window.showErrorMessage('No active editor');
                return;
            }

            const code = editor.document.getText(editor.selection);

            if (!code) {
                vscode.window.showWarningMessage('Select some code first');
                return;
            }

            const category = await vscode.window.showInputBox({
                prompt: 'Enter a category (e.g. Data Structures)'
            });

            if (!category) return;

            const name = await vscode.window.showInputBox({
                prompt: 'Enter a name for your snippet'
            });

            if (!name) return;

            const safeCategory = category.replace(/[<>:"\/\\|?*]/g, '_').trim();
            const safeName = name.replace(/[<>:"\/\\|?*]/g, '_').trim();

            if (!safeCategory || !safeName) {
                vscode.window.showErrorMessage('Invalid category or name');
                return;
            }

            const folder = path.join(
                context.globalStorageUri.fsPath,
                'snippets',
                safeCategory
            );

            fs.mkdirSync(folder, { recursive: true });

            const filePath = path.join(folder, safeName + '.txt');

            if (fs.existsSync(filePath)) {
                vscode.window.showWarningMessage(
                    'A snippet with this name already exists!'
                );
                return;
            }
            
            fs.writeFileSync(filePath, code, 'utf8');

            vscode.window.showInformationMessage('Snippet saved!');
        }
    );
        

    const showCommand = vscode.commands.registerCommand(
        'codesaver.showSnippets',
        async function () {
            const folder = path.join(
                context.globalStorageUri.fsPath,
                'snippets'
            );

            if (!fs.existsSync(folder)) {
                vscode.window.showInformationMessage('No saved snippets');
                return;
            }

            const categories = fs.readdirSync(folder, {
                withFileTypes: true
            }).filter(item => item.isDirectory()).map(item => item.name);

            if (categories.length === 0) {
                vscode.window.showInformationMessage('No saved snippets');
                return;
            }

            const category = await vscode.window.showQuickPick(categories, {
                placeHolder: 'Select a category'
            });

            if (!category) return;

            const categoryFolder = path.join(folder, category);

            const files = fs.readdirSync(categoryFolder).filter(
                file => file.endsWith('.txt')
            );

            if (files.length === 0) {
                vscode.window.showInformationMessage('No snippets in this category');
                return;
            }

            const selected = await vscode.window.showQuickPick(
                files.map(file => file.slice(0, -4)),
                { placeHolder: 'Select a snippet' }
            );

            if (!selected) return;

            const filePath = path.join(categoryFolder, selected + '.txt');
            const document = await vscode.workspace.openTextDocument(filePath);

            vscode.window.showTextDocument(document);
        }
    );

    const deleteCommand = vscode.commands.registerCommand(
        'codesaver.deleteSnippet',
        async function () {
            const folder = path.join(
                context.globalStorageUri.fsPath,
                'snippets'
            );

            if (!fs.existsSync(folder)) {
                vscode.window.showInformationMessage('No saved snippets');
                return;
            }

            const categories = fs.readdirSync(folder, {
                withFileTypes: true
            }).filter(item => item.isDirectory()).map(item => item.name);

            if (categories.length === 0) {
                vscode.window.showInformationMessage('No saved snippets');
                return;
            }

            const category = await vscode.window.showQuickPick(categories, {
                placeHolder: 'Select a category'
            });

            if (!category) return;

            const categoryFolder = path.join(folder, category);

            const files = fs.readdirSync(categoryFolder).filter(
                file => file.endsWith('.txt')
            );

            if (files.length === 0) {
                vscode.window.showInformationMessage('No snippets in this category');
                return;
            }

            const selected = await vscode.window.showQuickPick(
                files.map(file => file.slice(0, -4)),
                { placeHolder: 'Select a snippet to delete' }
            );

            if (!selected) return;

            fs.unlinkSync(path.join(categoryFolder, selected + '.txt'));

            vscode.window.showInformationMessage('Snippet deleted!');
        }
    );

    const searchCommand = vscode.commands.registerCommand(
        'codesaver.searchSnippets',
        async function () {
            const folder = path.join(
                context.globalStorageUri.fsPath,
                'snippets'
            );

            if (!fs.existsSync(folder)) {
                vscode.window.showInformationMessage('No saved snippets');
                return;
            }

            const searchText = await vscode.window.showInputBox({
                prompt: 'Enter category or snippet name'
            });

            if (!searchText) return;

            const categories = fs.readdirSync(folder, {
                withFileTypes: true
            }).filter(item => item.isDirectory());

            const snippets = [];

            for (const category of categories) {
                const categoryFolder = path.join(folder, category.name);

                const files = fs.readdirSync(categoryFolder);

                for (const file of files) {
                    if (file.endsWith('.txt')) {
                        snippets.push({
                            category: category.name,
                            name: file.slice(0, -4),
                            filePath: path.join(categoryFolder, file)
                        });
                    }
                }
            }

            const results = snippets.filter(item =>
                item.category.toLowerCase().includes(searchText.toLowerCase()) ||
                item.name.toLowerCase().includes(searchText.toLowerCase())
            );

            if (results.length === 0) {
                vscode.window.showInformationMessage('Nothing found');
                return;
            }

            const selected = await vscode.window.showQuickPick(
                results.map(item => ({
                    label: item.name,
                    description: item.category,
                    item: item
                })),
                { placeHolder: 'Select a snippet' }
            );

            if (!selected) return;

            const document = await vscode.workspace.openTextDocument(
                selected.item.filePath
            );

            vscode.window.showTextDocument(document);
        }
    );

    context.subscriptions.push(saveCommand, showCommand, deleteCommand, searchCommand);
}

function deactivate() {}

module.exports = {
    activate,
    deactivate
};
