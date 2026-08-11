import * as vscode from "vscode";
import { Config } from "./Config.js";
import { Indexer } from "./Indexer.js";
import { Provider } from "./Provider.js";

class Extention {
	to_dispose: () => void;
	constructor() {
		this.to_dispose = () => {};
	}
	init() {
		this.to_dispose();
		let config = new Config();
		let indexer = new Indexer(config);
		let provider = new Provider(indexer);
		const disposable1 = vscode.languages.registerDefinitionProvider(
			["javascript", "typescript", "javascriptreact", "typescriptreact"],
			provider,
		);
		const disposable2 = vscode.commands.registerCommand(
			"regexdefinition.reindex",
			() => {
				indexer.index();
			},
		);
		indexer.index();
		const configChangeListener = vscode.workspace.onDidChangeConfiguration(
			(event: vscode.ConfigurationChangeEvent) => {
				if (
					event.affectsConfiguration("regexdef.glob") ||
					event.affectsConfiguration("regexdef.exclude")
				) {
					this.init();
				}
			},
		);
		this.to_dispose = () => {
			disposable1.dispose();
			disposable2.dispose();
			indexer.dispose();
			configChangeListener.dispose();
		};
	}
	dispose() {
		this.to_dispose();
	}
}

export function activate(context: vscode.ExtensionContext) {
	let ext = new Extention();
	ext.init();
	context.subscriptions.push(ext);
}
export function deactivate() {}
