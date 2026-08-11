import * as vscode from "vscode";
import type { Config } from "./Config.js";
import { minimatch } from "minimatch";
function* findComments(text: string) {
    let regex = /\/\/\s*@regexdef-to\s*(.*?)\s*@regexdef-from\s*(.*?)\s*\n/g;
    for (let match of text.matchAll(regex)) {
        let to = match[1];
        let from = match[2];
        if (!from || !to) continue;
        for (let { args, pos } of findLoacions(text, to)) {
            yield ({ from, args, pos });
        }
    }
}
function stringifyArgs(args: string[]) {
    return args.join("№%#");
}
function* findLoacions(text: string, to: string) {
    let regex = new RegExp(to, "g");
    for (let match of text.matchAll(regex)) {
        let args = stringifyArgs(match.slice(1));
        let pos = match.index;
        yield ({ args, pos });
    }
}
function matchWithPosition(text: string, from_re: string, pos: number) {
    let re = new RegExp(from_re, "g");
    const allMatches = [...text.matchAll(re)];
    return allMatches.filter((match) => {
        const start = match.index;
        const end = start + match[0].length;
        return start <= pos && pos < end;
    });
}
class DefStore {
    definitions: {
        from_re: string;
        file: vscode.Uri;
        argss: Map<string, vscode.Position[]>;
    }[] = [];
    constructor() {}
    *lookup(text: string, pos: number) {
        for (let { from_re, file, argss } of this.definitions) {
            for (let match of matchWithPosition(text, from_re, pos)) {
                let args = match.slice(1);
                let target_positions = argss.get(stringifyArgs(args)) || [];
                for (let target_pos of target_positions) {
                    yield { file, target_pos };
                }
            }
        }
    }
    private find(file: vscode.Uri, from_re: string) {
        return this.definitions.filter((def) =>
            def.file.toString() == file.toString() && def.from_re == from_re
        );
    }
    add(file: vscode.Uri, from_re: string, args: string, pos: vscode.Position) {
        let def = this.find(file, from_re)[0];
        if (!def) {
            def = { from_re, file, argss: new Map() };
            this.definitions.push(def);
        }
        def.argss.set(args, def.argss.get(args) || []);
        def.argss.get(args)?.push(pos);
    }
    delete(file: vscode.Uri) {
        this.definitions = this.definitions.filter((def) =>
            def.file.toString() != file.toString()
        );
    }
}
class Watcher {
    watcher: vscode.FileSystemWatcher;
    constructor(
        glob: string,
        exclude: string,
        cb: (uri: vscode.Uri, type: "cr" | "del" | "ch") => void,
    ) {
        this.watcher = vscode.workspace.createFileSystemWatcher(
            glob,
            false,
            false,
            false,
        );
        this.watcher.onDidChange((uri) => {
            if (minimatch(uri.toString(), exclude)) return;
            cb(uri, "ch");
        });
        this.watcher.onDidCreate((uri) => {
            if (minimatch(uri.toString(), exclude)) return;
            cb(uri, "cr");
        });
        this.watcher.onDidDelete((uri) => {
            if (minimatch(uri.toString(), exclude)) return;
            cb(uri, "del");
        });
    }
    dispose() {
        this.watcher.dispose();
    }
}
export class Indexer {
    private index_in_progress = false;
    private store = new DefStore();
    watcher: Watcher;
    constructor(private config: Config) {
        this.watcher = new Watcher(config.glob, config.exclude, (uri) => {
            console.log("changed", uri.toString());
            this.indexFile(uri);
            console.log(this.store.definitions);
        });
    }
    dispose() {
        this.watcher.dispose();
    }
    async indexFile(file: vscode.Uri) {
        this.store.delete(file);
        try {
            const doc = await vscode.workspace.openTextDocument(file);
            const text = doc.getText();
            for (let comment of findComments(text)) {
                this.store.add(
                    file,
                    comment.from,
                    comment.args,
                    doc.positionAt(comment.pos),
                );
            }
        } catch (e) {
            if (
                e instanceof Error &&
                e.message.includes("Unable to resolve nonexistent file")
            ) {
                return;
            }
            throw e;
        }
    }
    lookup(text: string, pos: number) {
        return this.store.lookup(text, pos);
    }
    async index() {
        // let start = performance.now();
        if (this.index_in_progress) {
            vscode.window.showErrorMessage("already indexing...");
        }
        try {
            this.index_in_progress = true;
            let files = await vscode.workspace.findFiles(
                this.config.glob,
                this.config.exclude,
            );
            for (let file of files) {
                await this.indexFile(file);
            }
        } catch (e) {
            console.error(e);
            vscode.window.showErrorMessage("regexdef: can't index all files");
        } finally {
            this.index_in_progress = false;
        }
        // console.log(performance.now() - start, "ms to index");
    }
}
