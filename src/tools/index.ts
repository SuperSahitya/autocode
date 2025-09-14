// Export all tools for easy access
export {FileExplorer, fileExplorer} from './fileExplorer.js';
export {FileGrepper, fileGrepper} from './fileGrepper.js';
export {FileSearcher, fileSearcher} from './fileSearcher.js';
export {CodeEditor, codeEditor} from './codeEditor.js';
export {ProjectAnalyzer, projectAnalyzer} from './projectAnalyzer.js';
export {FileManager, fileManager} from './fileManager.js';
export {TerminalExecutor, terminalExecutor} from './terminalExecutor.js';

// Import instances for tool functions
import {fileExplorer} from './fileExplorer.js';
import {fileGrepper} from './fileGrepper.js';
import {fileSearcher} from './fileSearcher.js';
import {codeEditor} from './codeEditor.js';
import {projectAnalyzer} from './projectAnalyzer.js';
import {fileManager} from './fileManager.js';
import {terminalExecutor} from './terminalExecutor.js';

// Tool function wrappers for easier use
export const tools = {

	// Terminal Operations
	executeCommand: (command: string, options?: any) => {
		return terminalExecutor.executeCommand(command, options);
	},
	// Project Analysis
	analyzeProject: (rootPath?: string) => {
		return projectAnalyzer.analyzeProject(rootPath);
	},

	getProjectSummary: (rootPath?: string) => {
		return projectAnalyzer.getProjectSummary(rootPath);
	},

	// File Exploration
	exploreDirectory: (path: string) => {
		return fileExplorer.listDirectory(path);
	},

	getFileTree: (rootPath: string, maxDepth?: number) => {
		return fileExplorer.getFileTree(rootPath, maxDepth);
	},

	findFiles: (
		rootPath: string,
		pattern: string | RegExp,
		options?: {maxDepth?: number},
	) => {
		return fileExplorer.findFiles(rootPath, pattern, options);
	},

	// File Searching
	searchInFile: (
		filePath: string,
		searchTerm: string,
		options?: {
			caseSensitive?: boolean;
			regex?: boolean;
			contextLines?: number;
			maxMatches?: number;
		},
	) => {
		return fileSearcher.searchInFile(filePath, searchTerm, options);
	},

	searchInDirectory: (
		dirPath: string,
		searchTerm: string,
		filePattern?: string,
		options?: {
			caseSensitive?: boolean;
			regex?: boolean;
			maxResults?: number;
			includeContent?: boolean;
		},
	) => {
		return fileSearcher.searchInDirectory(
			dirPath,
			searchTerm,
			filePattern,
			options,
		);
	},

	getFileInSections: (filePath: string, sectionSize?: number) => {
		return fileSearcher.getFileInSections(filePath, sectionSize);
	},

	getLines: (
		filePath: string,
		startLine: number,
		endLine?: number,
		includeLineNumbers?: boolean,
	) => {
		return fileSearcher.getLines(
			filePath,
			startLine,
			endLine,
			includeLineNumbers,
		);
	},

	getLineContext: (
		filePath: string,
		lineNumber: number,
		contextSize?: number,
	) => {
		return fileSearcher.getLineContext(filePath, lineNumber, contextSize);
	},

	// Advanced Searching
	findFunctions: (filePath: string, functionName?: string) => {
		return fileSearcher.findFunctionDefinitions(filePath, functionName);
	},

	findClasses: (filePath: string, className?: string) => {
		return fileSearcher.findClassDefinitions(filePath, className);
	},

	findImports: (filePath: string, moduleName?: string) => {
		return fileSearcher.findImportStatements(filePath, moduleName);
	},

	// Grep Operations
	grepFiles: (
		searchPath: string,
		searchTerm: string,
		options?: {
			caseSensitive?: boolean;
			wholeWord?: boolean;
			regex?: boolean;
			maxResults?: number;
			contextLines?: number;
			filePattern?: string;
			excludePattern?: string;
		},
	) => {
		return fileGrepper.grepFiles(searchPath, searchTerm, options);
	},

	grepFile: (
		filePath: string,
		searchTerm: string,
		options?: {
			caseSensitive?: boolean;
			wholeWord?: boolean;
			regex?: boolean;
			contextLines?: number;
		},
	) => {
		return fileGrepper.grepFile(filePath, searchTerm, options);
	},

	findTodos: (searchPath: string) => {
		return fileGrepper.findTodos(searchPath);
	},

	// Code Editing
	replaceInFile: (
		filePath: string,
		searchText: string,
		replaceText: string,
		options?: {
			caseSensitive?: boolean;
			wholeWord?: boolean;
			regex?: boolean;
			preserveIndentation?: boolean;
			dryRun?: boolean;
			backup?: boolean;
		},
	) => {
		return codeEditor.replaceInFile(filePath, searchText, replaceText, options);
	},

	replaceInMultipleFiles: (
		filePaths: string[],
		searchText: string,
		replaceText: string,
		options?: {
			caseSensitive?: boolean;
			wholeWord?: boolean;
			regex?: boolean;
			preserveIndentation?: boolean;
			dryRun?: boolean;
			backup?: boolean;
		},
	) => {
		return codeEditor.replaceInMultipleFiles(
			filePaths,
			searchText,
			replaceText,
			options,
		);
	},

	insertText: (
		filePath: string,
		textToInsert: string,
		options?: {
			position?: 'before' | 'after' | 'at';
			targetLine?: number;
			searchPattern?: string;
			preserveIndentation?: boolean;
			addNewline?: boolean;
		},
	) => {
		return codeEditor.insertText(filePath, textToInsert, options);
	},

	deleteLines: (filePath: string, startLine: number, endLine?: number) => {
		return codeEditor.deleteLines(filePath, startLine, endLine);
	},

	replaceLines: (
		filePath: string,
		startLine: number,
		endLine: number,
		newContent: string,
		preserveIndentation?: boolean,
	) => {
		return codeEditor.replaceLines(
			filePath,
			startLine,
			endLine,
			newContent,
			preserveIndentation,
		);
	},

	formatCodeBlock: (
		code: string,
		indentLevel?: number,
		indentChar?: string,
	) => {
		return codeEditor.formatCodeBlock(code, indentLevel, indentChar);
	},

	getDiff: (original: string, modified: string) => {
		return codeEditor.getDiff(original, modified);
	},

	// File Management
	createFile: (
		filePath: string,
		content?: string,
		options?: {
			encoding?: BufferEncoding;
			overwrite?: boolean;
			createDirectories?: boolean;
		},
	) => {
		return fileManager.createFile(filePath, content, options);
	},

	createFiles: (
		files: Array<{path: string; content?: string}>,
		options?: {
			encoding?: BufferEncoding;
			overwrite?: boolean;
			createDirectories?: boolean;
		},
	) => {
		return fileManager.createFiles(files, options);
	},

	createDirectory: (
		dirPath: string,
		options?: {
			recursive?: boolean;
			overwrite?: boolean;
		},
	) => {
		return fileManager.createDirectory(dirPath, options);
	},

	deleteFile: (
		filePath: string,
		options?: {
			force?: boolean;
			backup?: boolean;
		},
	) => {
		return fileManager.deleteFile(filePath, options);
	},

	deleteDirectory: (
		dirPath: string,
		options?: {
			recursive?: boolean;
			force?: boolean;
			backup?: boolean;
		},
	) => {
		return fileManager.deleteDirectory(dirPath, options);
	},

	copyFile: (
		sourcePath: string,
		destinationPath: string,
		options?: {
			overwrite?: boolean;
			preserveTimestamps?: boolean;
		},
	) => {
		return fileManager.copyFile(sourcePath, destinationPath, options);
	},

	copyDirectory: (
		sourcePath: string,
		destinationPath: string,
		options?: {
			overwrite?: boolean;
			preserveTimestamps?: boolean;
			recursive?: boolean;
		},
	) => {
		return fileManager.copyDirectory(sourcePath, destinationPath, options);
	},

	moveFile: (
		sourcePath: string,
		destinationPath: string,
		options?: {
			overwrite?: boolean;
		},
	) => {
		return fileManager.move(sourcePath, destinationPath, options);
	},

	fileExists: (filePath: string) => {
		return fileManager.exists(filePath);
	},

	getFileInfo: (filePath: string) => {
		return fileManager.getInfo(filePath);
	},

	createProjectStructure: (
		basePath: string,
		structure: Record<string, string | Record<string, any>>,
		options?: {
			overwrite?: boolean;
		},
	) => {
		return fileManager.createProjectStructure(basePath, structure, options);
	},

	// Terminal Execution
	executeSync: (
		command: string,
		options?: {
			cwd?: string;
			timeout?: number;
			env?: Record<string, string>;
			shell?: boolean;
			encoding?: BufferEncoding;
			maxBuffer?: number;
		},
	) => {
		return terminalExecutor.executeSync(command, options);
	},

	executeAsync: (
		command: string,
		options?: {
			cwd?: string;
			timeout?: number;
			env?: Record<string, string>;
			shell?: boolean;
			encoding?: BufferEncoding;
			onStdout?: (data: string) => void;
			onStderr?: (data: string) => void;
			onExit?: (code: number | null) => void;
		},
	) => {
		return terminalExecutor.executeAsync(command, options);
	},

	executeLongRunning: (
		command: string,
		options?: {
			cwd?: string;
			env?: Record<string, string>;
			shell?: boolean;
			onStdout?: (data: string) => void;
			onStderr?: (data: string) => void;
			onExit?: (code: number | null) => void;
		},
	) => {
		return terminalExecutor.executeLongRunning(command, options);
	},

	executeSequence: (
		commands: string[],
		options?: {
			cwd?: string;
			timeout?: number;
			env?: Record<string, string>;
			shell?: boolean;
		},
	) => {
		return terminalExecutor.executeSequence(commands, options);
	},

	executeParallel: (
		commands: string[],
		options?: {
			cwd?: string;
			timeout?: number;
			env?: Record<string, string>;
			shell?: boolean;
		},
	) => {
		return terminalExecutor.executeParallel(commands, options);
	},

	killProcess: (pid: number, signal?: NodeJS.Signals) => {
		return terminalExecutor.killProcess(pid, signal);
	},

	getRunningProcesses: () => {
		return terminalExecutor.getRunningProcesses();
	},

	getCommandHistory: () => {
		return terminalExecutor.getCommandHistory();
	},

	clearCommandHistory: () => {
		return terminalExecutor.clearHistory();
	},

	isCommandAvailable: (command: string) => {
		return terminalExecutor.isCommandAvailable(command);
	},

	getSystemInfo: () => {
		return terminalExecutor.getSystemInfo();
	},

	changeDirectory: (newPath: string) => {
		return terminalExecutor.changeDirectory(newPath);
	},

	getCurrentDirectory: () => {
		return terminalExecutor.getCurrentDirectory();
	},

	// Development Commands
	npmInstall: (
		packages?: string[],
		options?: {
			cwd?: string;
			timeout?: number;
		},
	) => {
		return terminalExecutor.developmentCommands.npmInstall(packages, options);
	},

	npmRun: (
		script: string,
		options?: {
			cwd?: string;
			timeout?: number;
		},
	) => {
		return terminalExecutor.developmentCommands.npmRun(script, options);
	},

	gitStatus: (options?: {cwd?: string}) => {
		return terminalExecutor.developmentCommands.gitStatus(options);
	},

	gitAdd: (
		files?: string[],
		options?: {
			cwd?: string;
		},
	) => {
		return terminalExecutor.developmentCommands.gitAdd(files, options);
	},

	gitCommit: (
		message: string,
		options?: {
			cwd?: string;
		},
	) => {
		return terminalExecutor.developmentCommands.gitCommit(message, options);
	},

	gitPush: (
		remote?: string,
		branch?: string,
		options?: {
			cwd?: string;
			timeout?: number;
		},
	) => {
		return terminalExecutor.developmentCommands.gitPush(
			remote,
			branch,
			options,
		);
	},

	build: (
		tool?: 'webpack' | 'vite' | 'tsc' | 'babel' | 'npm',
		options?: {
			cwd?: string;
			timeout?: number;
		},
	) => {
		return terminalExecutor.developmentCommands.build(tool, options);
	},

	startDevServer: (
		port?: number,
		options?: {
			cwd?: string;
			onStdout?: (data: string) => void;
			onStderr?: (data: string) => void;
			onExit?: (code: number | null) => void;
		},
	) => {
		return terminalExecutor.developmentCommands.startDevServer(port, options);
	},
};

// Convenience aliases
export const analyze = tools.analyzeProject;
export const explore = tools.exploreDirectory;
export const search = tools.searchInDirectory;
export const grep = tools.grepFiles;
export const replace = tools.replaceInFile;
export const insert = tools.insertText;

// File management aliases
export const createFile = tools.createFile;
export const createDir = tools.createDirectory;
export const deleteFile = tools.deleteFile;
export const deleteDir = tools.deleteDirectory;
export const copyFile = tools.copyFile;
export const moveFile = tools.moveFile;

// Terminal aliases
export const exec = tools.executeSync;
export const run = tools.executeAsync;
export const npm = tools.npmRun;
export const git = {
	status: tools.gitStatus,
	add: tools.gitAdd,
	commit: tools.gitCommit,
	push: tools.gitPush,
};
