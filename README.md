### Go To Definition via RegExp

An extension that allows you to add custom **Go to Definition** markers across your codebase using JavaScript Regular Expressions. 

### 🚀 Usage

Add a definition comment anywhere in your project to link matching text patterns: 

```js
// @regexdef-to abcd @regexdef-from efgh
```
* **Ctrl + Click** (or F12) on any text matching efgh in **any file**.
* The editor will instantly navigate to the matching abcd pattern.
* Note: Navigation target (-to) **must exist within the file containing the definition comment**.

### Using Capture Groups

You can use RegExp capture groups to create dynamic, exact matches between files. 

```js
// @regexdef-to define\("(\w+)"\) @regexdef-from use\("(\w+)"\)
```
* Clicking use("cat") will successfully navigate to define("cat").
* Clicking use("cat") will **not** match or navigate to define("dog").

### ⚙️ Configuration

Configure the extension behavior in your settings using the following properties: 

* **glob**: A glob pattern defining the files the extension will scan for definition comments.
* **exclude**: A glob pattern defining the files or folders the extension will completely ignore.