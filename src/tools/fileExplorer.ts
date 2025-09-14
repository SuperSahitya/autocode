import * as fs from 'fs';
import * as path from 'path';

interface FileInfo {
	name: string;
	type: 'file' | 'directory';
	path: string;
	size?: number;
	extension?: string;
}

interface ProjectStructure {
	root: string;
	files: FileInfo[];
	directories: FileInfo[];
	totalFiles: number;
	totalDirectories: number;
	ignoredPaths: string[];
}

export class FileExplorer {
	private readonly ignoredFolders = [
		'node_modules',
		'.git',
		'dist',
		'build',
		'coverage',
		'venv',
		'.venv',
		'env',
		'.env',
		'__pycache__',
		'.pytest_cache',
		'.mypy_cache',
		'target',
		'bin',
		'obj',
		'.next',
		'.nuxt',
		'vendor',
		'bower_components',
	];

	private readonly ignoredFiles = [
		'.DS_Store',
		'Thumbs.db',
		'desktop.ini',
		'*.log',
		'*.tmp',
		'*.temp',
		'*.lock',
		'.gitignore',
		'.prettierignore',
		'.eslintignore',
	];

	/**
	 * Explore the current directory and return project structure
	 */
	public exploreProject(rootPath: string = process.cwd()): ProjectStructure {
		const structure: ProjectStructure = {
			root: rootPath,
			files: [],
			directories: [],
			totalFiles: 0,
			totalDirectories: 0,
			ignoredPaths: [],
		};

		this.traverseDirectory(rootPath, structure);
		return structure;
	}

	/**
	 * Get files in a specific directory
	 */
	public listDirectory(dirPath: string): FileInfo[] {
		try {
			const items = fs.readdirSync(dirPath, {withFileTypes: true});
			const result: FileInfo[] = [];

			for (const item of items) {
				const itemPath = path.join(dirPath, item.name);

				if (this.shouldIgnore(item.name, item.isDirectory())) {
					continue;
				}

				const fileInfo: FileInfo = {
					name: item.name,
					type: item.isDirectory() ? 'directory' : 'file',
					path: itemPath,
				};

				if (item.isFile()) {
					const stats = fs.statSync(itemPath);
					fileInfo.size = stats.size;
					fileInfo.extension = path.extname(item.name);
				}

				result.push(fileInfo);
			}

			return result;
		} catch (error) {
			throw new Error(`Failed to list directory ${dirPath}: ${error}`);
		}
	}

	/**
	 * Find files by pattern or extension
	 */
	public findFiles(
		rootPath: string,
		pattern: string | RegExp,
		options: {maxDepth?: number; includeContent?: boolean} = {},
	): FileInfo[] {
		const {maxDepth = 10, includeContent = false} = options;
		const results: FileInfo[] = [];

		this.searchFiles(rootPath, pattern, results, 0, maxDepth, includeContent);
		return results;
	}

	/**
	 * Get file tree structure as a formatted string
	 */
	public getFileTree(rootPath: string, maxDepth: number = 5): string {
		const tree: string[] = [];
		this.buildFileTree(rootPath, '', true, tree, 0, maxDepth);
		return tree.join('\n');
	}

	private traverseDirectory(
		dirPath: string,
		structure: ProjectStructure,
		depth: number = 0,
	): void {
		if (depth > 10) return; // Prevent infinite recursion

		try {
			const items = fs.readdirSync(dirPath, {withFileTypes: true});

			for (const item of items) {
				const itemPath = path.join(dirPath, item.name);

				if (this.shouldIgnore(item.name, item.isDirectory())) {
					structure.ignoredPaths.push(itemPath);
					continue;
				}

				const fileInfo: FileInfo = {
					name: item.name,
					type: item.isDirectory() ? 'directory' : 'file',
					path: itemPath,
				};

				if (item.isDirectory()) {
					structure.directories.push(fileInfo);
					structure.totalDirectories++;
					this.traverseDirectory(itemPath, structure, depth + 1);
				} else {
					const stats = fs.statSync(itemPath);
					fileInfo.size = stats.size;
					fileInfo.extension = path.extname(item.name);
					structure.files.push(fileInfo);
					structure.totalFiles++;
				}
			}
		} catch (error) {
			console.warn(`Warning: Could not read directory ${dirPath}: ${error}`);
		}
	}

	private searchFiles(
		dirPath: string,
		pattern: string | RegExp,
		results: FileInfo[],
		currentDepth: number,
		maxDepth: number,
		includeContent: boolean,
	): void {
		if (currentDepth > maxDepth) return;

		try {
			const items = fs.readdirSync(dirPath, {withFileTypes: true});

			for (const item of items) {
				const itemPath = path.join(dirPath, item.name);

				if (this.shouldIgnore(item.name, item.isDirectory())) {
					continue;
				}

				if (item.isFile() && this.matchesPattern(item.name, pattern)) {
					const stats = fs.statSync(itemPath);
					const fileInfo: FileInfo = {
						name: item.name,
						type: 'file',
						path: itemPath,
						size: stats.size,
						extension: path.extname(item.name),
					};

					results.push(fileInfo);
				} else if (item.isDirectory()) {
					this.searchFiles(
						itemPath,
						pattern,
						results,
						currentDepth + 1,
						maxDepth,
						includeContent,
					);
				}
			}
		} catch (error) {
			console.warn(
				`Warning: Could not search in directory ${dirPath}: ${error}`,
			);
		}
	}

	private buildFileTree(
		dirPath: string,
		prefix: string,
		isLast: boolean,
		tree: string[],
		currentDepth: number,
		maxDepth: number,
	): void {
		if (currentDepth > maxDepth) return;

		const dirName = path.basename(dirPath);
		const connector = isLast ? '└── ' : '├── ';
		tree.push(prefix + connector + dirName);

		try {
			const items = fs
				.readdirSync(dirPath, {withFileTypes: true})
				.filter(item => !this.shouldIgnore(item.name, item.isDirectory()))
				.sort((a, b) => {
					// Directories first, then files
					if (a.isDirectory() && !b.isDirectory()) return -1;
					if (!a.isDirectory() && b.isDirectory()) return 1;
					return a.name.localeCompare(b.name);
				});

			const newPrefix = prefix + (isLast ? '    ' : '│   ');

			items.forEach((item, index) => {
				const itemPath = path.join(dirPath, item.name);
				const isLastItem = index === items.length - 1;

				if (item.isDirectory()) {
					this.buildFileTree(
						itemPath,
						newPrefix,
						isLastItem,
						tree,
						currentDepth + 1,
						maxDepth,
					);
				} else {
					const connector = isLastItem ? '└── ' : '├── ';
					tree.push(newPrefix + connector + item.name);
				}
			});
		} catch (error) {
			console.warn(
				`Warning: Could not build tree for directory ${dirPath}: ${error}`,
			);
		}
	}

	private shouldIgnore(name: string, isDirectory: boolean): boolean {
		if (isDirectory) {
			return this.ignoredFolders.includes(name) || name.startsWith('.');
		} else {
			return (
				this.ignoredFiles.some(pattern => {
					if (pattern.includes('*')) {
						const regex = new RegExp(pattern.replace(/\*/g, '.*'));
						return regex.test(name);
					}
					return name === pattern;
				}) || name.startsWith('.')
			);
		}
	}

	private matchesPattern(filename: string, pattern: string | RegExp): boolean {
		if (pattern instanceof RegExp) {
			return pattern.test(filename);
		}

		if (pattern.includes('*')) {
			const regex = new RegExp(pattern.replace(/\*/g, '.*'));
			return regex.test(filename);
		}

		return filename.includes(pattern);
	}
}

export const fileExplorer = new FileExplorer();
