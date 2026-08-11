import * as vscode from "vscode";

export class Config {
    glob: string;
    exclude: string;
    constructor() {
        const config = vscode.workspace.getConfiguration("regexdef");
        this.glob = config.get<string>("glob", "**/*.{js,ts,jsx,tsx}");
        this.exclude = config.get<string>("exclude", "**/node_modules/**");
    }
    checkChangeEvent(event: vscode.ConfigurationChangeEvent) {
        return event.affectsConfiguration("regexdef.glob") ||
            event.affectsConfiguration("regexdef.exclude");
    }
}
