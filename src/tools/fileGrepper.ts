import * as fs from 'fs';
import * as path from 'path';

interface SearchResult {
	file: string;
	line: number;
	column: number;
	match: string;
	context: {
		before: string[];
		after: string[];
	};
}

interface GrepOptions {
	caseSensitive?: boolean;
	wholeWord?: boolean;
	regex?: boolean;
	maxResults?: number;
	contextLines?: number;
	includeLineNumbers?: boolean;
	filePattern?: string;
	excludePattern?: string;
}

export class FileGrepper {
	private readonly defaultIgnorePatterns = [
		/node_modules/,
		/\.git/,
		/dist/,
		/build/,
		/coverage/,
		/venv/,
		/\.venv/,
		/__pycache__/,
		/\.pytest_cache/,
		/\.mypy_cache/,
		/target/,
		/bin/,
		/obj/,
		/\.next/,
		/\.nuxt/,
		/vendor/,
		/bower_components/,
	];

	/**
	 * Search for text across multiple files
	 */
	public grepFiles(
		searchPath: string,
		searchTerm: string,
		options: GrepOptions = {},
	): SearchResult[] {
		const {
			caseSensitive = false,
			wholeWord = false,
			regex = false,
			maxResults = 1000,
			contextLines = 2,
			filePattern,
			excludePattern,
		} = options;

		const results: SearchResult[] = [];
		const searchRegex = this.createSearchRegex(
			searchTerm,
			caseSensitive,
			wholeWord,
			regex,
		);

		this.searchInDirectory(
			searchPath,
			searchRegex,
			results,
			options,
			maxResults,
		);
		return results.slice(0, maxResults);
	}

	/**
	 * Search within a specific file
	 */
	public grepFile(
		filePath: string,
		searchTerm: string,
		options: GrepOptions = {},
	): SearchResult[] {
		const {
			caseSensitive = false,
			wholeWord = false,
			regex = false,
			contextLines = 2,
		} = options;

		try {
			const content = fs.readFileSync(filePath, 'utf8');
			const lines = content.split('\n');
			const searchRegex = this.createSearchRegex(
				searchTerm,
				caseSensitive,
				wholeWord,
				regex,
			);
			const results: SearchResult[] = [];

			for (let i = 0; i < lines.length; i++) {
				const line = lines[i];
				const match = line.match(searchRegex);

				if (match) {
					const result: SearchResult = {
						file: filePath,
						line: i + 1,
						column: match.index || 0,
						match: match[0],
						context: {
							before: this.getContextLines(lines, i, contextLines, 'before'),
							after: this.getContextLines(lines, i, contextLines, 'after'),
						},
					};
					results.push(result);
				}
			}

			return results;
		} catch (error) {
			throw new Error(`Failed to search in file ${filePath}: ${error}`);
		}
	}

	/**
	 * Search for function definitions
	 */
	public findFunctions(
		searchPath: string,
		functionName?: string,
		fileExtensions: string[] = [
			'.ts',
			'.js',
			'.tsx',
			'.jsx',
			'.py',
			'.java',
			'.cpp',
			'.c',
		],
	): SearchResult[] {
		const patterns = {
			typescript:
				/(?:export\s+)?(?:async\s+)?function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\(|(\w+)\s*:\s*\([^)]*\)\s*=>/g,
			javascript:
				/(?:export\s+)?(?:async\s+)?function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\(/g,
			python: /def\s+(\w+)\s*\(/g,
			java: /(?:public|private|protected)?\s*(?:static)?\s*\w+\s+(\w+)\s*\(/g,
			cpp: /(?:\w+\s+)?(\w+)\s*\([^)]*\)\s*{/g,
		};

		const results: SearchResult[] = [];
		const searchRegex = functionName
			? new RegExp(
					`(?:function\\s+${functionName}|const\\s+${functionName}\\s*=|${functionName}\\s*:)`,
					'i',
			  )
			: patterns.typescript;

		this.searchInDirectory(searchPath, searchRegex, results, {
			filePattern: `\\.(${fileExtensions
				.map(ext => ext.replace('.', ''))
				.join('|')})$`,
			contextLines: 3,
		});

		return results;
	}

	/**
	 * Search for class definitions
	 */
	public findClasses(
		searchPath: string,
		className?: string,
		fileExtensions: string[] = [
			'.ts',
			'.js',
			'.tsx',
			'.jsx',
			'.py',
			'.java',
			'.cpp',
		],
	): SearchResult[] {
		const classPattern = className
			? new RegExp(`class\\s+${className}`, 'i')
			: /class\s+(\w+)/g;

		const results: SearchResult[] = [];
		this.searchInDirectory(searchPath, classPattern, results, {
			filePattern: `\\.(${fileExtensions
				.map(ext => ext.replace('.', ''))
				.join('|')})$`,
			contextLines: 3,
		});

		return results;
	}

	/**
	 * Search for imports/requires
	 */
	public findImports(
		searchPath: string,
		moduleName?: string,
		fileExtensions: string[] = ['.ts', '.js', '.tsx', '.jsx', '.py'],
	): SearchResult[] {
		const importPattern = moduleName
			? new RegExp(
					`(?:import.*from\\s+['"].*${moduleName}|require\\s*\\(['"].*${moduleName}|from\\s+${moduleName}\\s+import)`,
					'i',
			  )
			: /(?:import\s+.*from\s+['"]|require\s*\(['"]|from\s+\w+\s+import)/g;

		const results: SearchResult[] = [];
		this.searchInDirectory(searchPath, importPattern, results, {
			filePattern: `\\.(${fileExtensions
				.map(ext => ext.replace('.', ''))
				.join('|')})$`,
			contextLines: 1,
		});

		return results;
	}

	/**
	 * Get section of file around a specific line
	 */
	public getFileSection(
		filePath: string,
		startLine: number,
		endLine?: number,
		includeLineNumbers: boolean = true,
	): string {
		try {
			const content = fs.readFileSync(filePath, 'utf8');
			const lines = content.split('\n');

			const start = Math.max(0, startLine - 1);
			const end = endLine ? Math.min(lines.length, endLine) : start + 10;

			const selectedLines = lines.slice(start, end);

			if (includeLineNumbers) {
				return selectedLines
					.map(
						(line, index) =>
							`${(start + index + 1).toString().padStart(4)}: ${line}`,
					)
					.join('\n');
			}

			return selectedLines.join('\n');
		} catch (error) {
			throw new Error(`Failed to read file section from ${filePath}: ${error}`);
		}
	}

	/**
	 * Find TODO/FIXME comments
	 */
	public findTodos(searchPath: string): SearchResult[] {
		const todoPattern = /(?:TODO|FIXME|HACK|NOTE|BUG)[\s:]\s*(.+)/gi;
		const results: SearchResult[] = [];

		this.searchInDirectory(searchPath, todoPattern, results, {
			contextLines: 1,
			excludePattern: 'node_modules|dist|build',
		});

		return results;
	}

	private createSearchRegex(
		searchTerm: string,
		caseSensitive: boolean,
		wholeWord: boolean,
		isRegex: boolean,
	): RegExp {
		let pattern = searchTerm;

		if (!isRegex) {
			pattern = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		}

		if (wholeWord) {
			pattern = `\\b${pattern}\\b`;
		}

		const flags = caseSensitive ? 'g' : 'gi';
		return new RegExp(pattern, flags);
	}

	private searchInDirectory(
		dirPath: string,
		searchRegex: RegExp,
		results: SearchResult[],
		options: GrepOptions = {},
		maxResults: number = 1000,
	): void {
		if (results.length >= maxResults) return;

		try {
			const items = fs.readdirSync(dirPath, {withFileTypes: true});

			for (const item of items) {
				const itemPath = path.join(dirPath, item.name);

				if (this.shouldIgnoreDirectory(itemPath)) {
					continue;
				}

				if (item.isFile()) {
					if (this.shouldIncludeFile(itemPath, options)) {
						const fileResults = this.searchInFile(
							itemPath,
							searchRegex,
							options,
						);
						results.push(...fileResults);

						if (results.length >= maxResults) break;
					}
				} else if (item.isDirectory()) {
					this.searchInDirectory(
						itemPath,
						searchRegex,
						results,
						options,
						maxResults,
					);
				}
			}
		} catch (error) {
			console.warn(
				`Warning: Could not search in directory ${dirPath}: ${error}`,
			);
		}
	}

	private searchInFile(
		filePath: string,
		searchRegex: RegExp,
		options: GrepOptions = {},
	): SearchResult[] {
		const {contextLines = 2} = options;
		const results: SearchResult[] = [];

		try {
			const content = fs.readFileSync(filePath, 'utf8');
			const lines = content.split('\n');

			for (let i = 0; i < lines.length; i++) {
				const line = lines[i];
				let match;

				while ((match = searchRegex.exec(line)) !== null) {
					const result: SearchResult = {
						file: filePath,
						line: i + 1,
						column: match.index || 0,
						match: match[0],
						context: {
							before: this.getContextLines(lines, i, contextLines, 'before'),
							after: this.getContextLines(lines, i, contextLines, 'after'),
						},
					};
					results.push(result);

					if (!searchRegex.global) break;
				}

				// Reset regex lastIndex if not global
				if (!searchRegex.global) {
					searchRegex.lastIndex = 0;
				}
			}
		} catch (error) {
			console.warn(`Warning: Could not search in file ${filePath}: ${error}`);
		}

		return results;
	}

	private getContextLines(
		lines: string[],
		currentIndex: number,
		contextCount: number,
		direction: 'before' | 'after',
	): string[] {
		const result: string[] = [];

		if (direction === 'before') {
			const start = Math.max(0, currentIndex - contextCount);
			const end = currentIndex;

			for (let i = start; i < end; i++) {
				result.push(lines[i]);
			}
		} else {
			const start = currentIndex + 1;
			const end = Math.min(lines.length, currentIndex + contextCount + 1);

			for (let i = start; i < end; i++) {
				result.push(lines[i]);
			}
		}

		return result;
	}

	private shouldIgnoreDirectory(dirPath: string): boolean {
		return this.defaultIgnorePatterns.some(pattern => pattern.test(dirPath));
	}

	private shouldIncludeFile(filePath: string, options: GrepOptions): boolean {
		const {filePattern, excludePattern} = options;

		if (excludePattern && new RegExp(excludePattern).test(filePath)) {
			return false;
		}

		if (filePattern && !new RegExp(filePattern).test(filePath)) {
			return false;
		}

		// Skip binary files and common non-text files
		const ext = path.extname(filePath).toLowerCase();
		const binaryExtensions = [
			'.exe',
			'.bin',
			'.jpg',
			'.jpeg',
			'.png',
			'.gif',
			'.pdf',
			'.zip',
			'.tar',
			'.gz',
		];

		return !binaryExtensions.includes(ext);
	}
}

export const fileGrepper = new FileGrepper();
