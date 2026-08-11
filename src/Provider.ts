import * as vscode from "vscode";
import type { Indexer } from "./Indexer.js";

export class Provider implements vscode.DefinitionProvider {
    constructor(private indexer: Indexer) {}
    async provideDefinition(
        document: vscode.TextDocument,
        position: vscode.Position,
        token: vscode.CancellationToken,
    ): Promise<vscode.Definition | undefined> {
        let pos = document.offsetAt(position);
        const text = document.getText();
        let targets = [...this.indexer.lookup(text, pos)];
        return targets.map((target) =>
            new vscode.Location(
                target.file,
                target.target_pos,
            )
        );
    }
}
