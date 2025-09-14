import * as fs from 'fs';
import * as path from 'path';

interface FileSection {
	start: number;
	end: number;
	content: string;
	lineCount: number;
}

interface SearchMatch {
	line: number;
	column: number;
	match: string;
	fullLine: string;
}

interface ReplaceOptions {
	caseSensitive?: boolean;
	wholeWord?: boolean;
	regex?: boolean;
	preserveIndentation?: boolean;
	dryRun?: boolean;
}

interface EditResult {
	success: boolean;
	originalContent: string;
	newContent: string;
	changes: Array<{
		line: number;
		oldContent: string;
		newContent: string;
	}>;
	error?: string;
}

export class FileSearcher {
	/**
	 * Search within a file and return matches with context
	 */
	public searchInFile(
		filePath: string,
		searchTerm: string,
		options: {
			caseSensitive?: boolean;
			regex?: boolean;
			contextLines?: number;
			maxMatches?: number;
		} = {},
	): SearchMatch[] {
		const {
			caseSensitive = false,
			regex = false,
			contextLines = 3,
			maxMatches = 100,
		} = options;

		try {
			const content = fs.readFileSync(filePath, 'utf8');
			const lines = content.split('\n');
			const matches: SearchMatch[] = [];

			const searchRegex = this.createSearchRegex(
				searchTerm,
				caseSensitive,
				false,
				regex,
			);

			for (let i = 0; i < lines.length && matches.length < maxMatches; i++) {
				const line = lines[i];
				let match;

				while ((match = searchRegex.exec(line)) !== null) {
					matches.push({
						line: i + 1,
						column: match.index || 0,
						match: match[0],
						fullLine: line,
					});

					if (!searchRegex.global) break;
				}

				if (!searchRegex.global) {
					searchRegex.lastIndex = 0;
				}
			}

			return matches;
		} catch (error) {
			throw new Error(`Failed to search in file ${filePath}: ${error}`);
		}
	}

	/**
	 * Get file content in sections (useful for large files)
	 */
	public getFileInSections(
		filePath: string,
		sectionSize: number = 100,
	): FileSection[] {
		try {
			const content = fs.readFileSync(filePath, 'utf8');
			const lines = content.split('\n');
			const sections: FileSection[] = [];

			for (let i = 0; i < lines.length; i += sectionSize) {
				const start = i;
				const end = Math.min(i + sectionSize, lines.length);
				const sectionLines = lines.slice(start, end);

				sections.push({
					start: start + 1,
					end: end,
					content: sectionLines.join('\n'),
					lineCount: end - start,
				});
			}

			return sections;
		} catch (error) {
			throw new Error(`Failed to read file ${filePath}: ${error}`);
		}
	}

	/**
	 * Get specific lines from a file
	 */
	public getLines(
		filePath: string,
		startLine: number,
		endLine?: number,
		includeLineNumbers: boolean = true,
	): string {
		try {
			const content = fs.readFileSync(filePath, 'utf8');
			const lines = content.split('\n');

			const start = Math.max(0, startLine - 1);
			const end = endLine ? Math.min(lines.length, endLine) : lines.length;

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
			throw new Error(`Failed to read lines from ${filePath}: ${error}`);
		}
	}

	/**
	 * Find the context around a specific line number
	 */
	public getLineContext(
		filePath: string,
		lineNumber: number,
		contextSize: number = 5,
	): {
		before: string[];
		target: string;
		after: string[];
		lineNumbers: {
			start: number;
			target: number;
			end: number;
		};
	} {
		try {
			const content = fs.readFileSync(filePath, 'utf8');
			const lines = content.split('\n');

			const targetIndex = lineNumber - 1;
			const startIndex = Math.max(0, targetIndex - contextSize);
			const endIndex = Math.min(lines.length - 1, targetIndex + contextSize);

			return {
				before: lines.slice(startIndex, targetIndex),
				target: lines[targetIndex] || '',
				after: lines.slice(targetIndex + 1, endIndex + 1),
				lineNumbers: {
					start: startIndex + 1,
					target: lineNumber,
					end: endIndex + 1,
				},
			};
		} catch (error) {
			throw new Error(`Failed to get line context from ${filePath}: ${error}`);
		}
	}

	/**
	 * Search for patterns across multiple files in a directory
	 */
	public searchInDirectory(
		dirPath: string,
		searchTerm: string,
		filePattern: string = '.*\\.(ts|js|tsx|jsx|py|java|cpp|c|h|cs|php|rb|go|rs)$',
		options: {
			caseSensitive?: boolean;
			regex?: boolean;
			maxResults?: number;
			includeContent?: boolean;
		} = {},
	): Array<{
		file: string;
		matches: SearchMatch[];
		totalMatches: number;
	}> {
		const {
			caseSensitive = false,
			regex = false,
			maxResults = 1000,
			includeContent = true,
		} = options;

		const results: Array<{
			file: string;
			matches: SearchMatch[];
			totalMatches: number;
		}> = [];
		let totalResults = 0;

		this.searchDirectoryRecursive(
			dirPath,
			searchTerm,
			new RegExp(filePattern),
			caseSensitive,
			regex,
			results,
			totalResults,
			maxResults,
			includeContent,
		);

		return results;
	}

	/**
	 * Find function or method definitions in a file
	 */
	public findFunctionDefinitions(
		filePath: string,
		functionName?: string,
	): SearchMatch[] {
		const ext = path.extname(filePath).toLowerCase();
		let pattern: string;

		switch (ext) {
			case '.ts':
			case '.tsx':
			case '.js':
			case '.jsx':
				pattern = functionName
					? `(?:export\\s+)?(?:async\\s+)?(?:function\\s+${functionName}|const\\s+${functionName}\\s*=|${functionName}\\s*:)`
					: '(?:export\\s+)?(?:async\\s+)?(?:function\\s+(\\w+)|const\\s+(\\w+)\\s*=|([\\w]+)\\s*:)';
				break;
			case '.py':
				pattern = functionName
					? `def\\s+${functionName}\\s*\\(`
					: 'def\\s+(\\w+)\\s*\\(';
				break;
			case '.java':
			case '.cs':
				pattern = functionName
					? `(?:public|private|protected)?\\s*(?:static)?\\s*\\w+\\s+${functionName}\\s*\\(`
					: '(?:public|private|protected)?\\s*(?:static)?\\s*\\w+\\s+(\\w+)\\s*\\(';
				break;
			default:
				pattern = functionName ? `\\b${functionName}\\s*\\(` : '\\w+\\s*\\(';
		}

		return this.searchInFile(filePath, pattern, {
			regex: true,
			contextLines: 3,
			maxMatches: 50,
		});
	}

	/**
	 * Find class definitions in a file
	 */
	public findClassDefinitions(
		filePath: string,
		className?: string,
	): SearchMatch[] {
		const pattern = className ? `class\\s+${className}\\b` : 'class\\s+(\\w+)';

		return this.searchInFile(filePath, pattern, {
			regex: true,
			contextLines: 3,
			maxMatches: 20,
		});
	}

	/**
	 * Find import statements in a file
	 */
	public findImportStatements(
		filePath: string,
		moduleName?: string,
	): SearchMatch[] {
		const ext = path.extname(filePath).toLowerCase();
		let pattern: string;

		switch (ext) {
			case '.ts':
			case '.tsx':
			case '.js':
			case '.jsx':
				pattern = moduleName
					? `(?:import.*from\\s+['\\"].*${moduleName}|require\\s*\\(['\\"].*${moduleName})`
					: '(?:import\\s+.*from\\s+[\'\\"]|require\\s*\\([\'\\"])';
				break;
			case '.py':
				pattern = moduleName
					? `(?:from\\s+${moduleName}\\s+import|import\\s+${moduleName})`
					: '(?:from\\s+\\w+\\s+import|import\\s+\\w+)';
				break;
			default:
				pattern = moduleName ? `import.*${moduleName}` : 'import\\s+';
		}

		return this.searchInFile(filePath, pattern, {
			regex: true,
			contextLines: 1,
			maxMatches: 100,
		});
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

	private searchDirectoryRecursive(
		dirPath: string,
		searchTerm: string,
		filePattern: RegExp,
		caseSensitive: boolean,
		regex: boolean,
		results: Array<{
			file: string;
			matches: SearchMatch[];
			totalMatches: number;
		}>,
		totalResults: number,
		maxResults: number,
		includeContent: boolean,
	): void {
		if (totalResults >= maxResults) return;

		try {
			const items = fs.readdirSync(dirPath, {withFileTypes: true});

			for (const item of items) {
				if (totalResults >= maxResults) break;

				const itemPath = path.join(dirPath, item.name);

				if (this.shouldIgnorePath(itemPath)) {
					continue;
				}

				if (item.isFile() && filePattern.test(item.name)) {
					const matches = this.searchInFile(itemPath, searchTerm, {
						caseSensitive,
						regex,
						maxMatches: 50,
					});

					if (matches.length > 0) {
						results.push({
							file: itemPath,
							matches: includeContent ? matches : [],
							totalMatches: matches.length,
						});
						totalResults += matches.length;
					}
				} else if (item.isDirectory()) {
					this.searchDirectoryRecursive(
						itemPath,
						searchTerm,
						filePattern,
						caseSensitive,
						regex,
						results,
						totalResults,
						maxResults,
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

	private shouldIgnorePath(filePath: string): boolean {
		const ignorePaths = [
			'node_modules',
			'.git',
			'dist',
			'build',
			'coverage',
			'venv',
			'.venv',
			'__pycache__',
			'.pytest_cache',
			'target',
			'bin',
			'obj',
			'.next',
			'.nuxt',
			'vendor',
		];

		return ignorePaths.some(ignore => filePath.includes(ignore));
	}
}

export const fileSearcher = new FileSearcher();
