import * as fs from 'fs';
import * as path from 'path';

interface ReplaceOptions {
	caseSensitive?: boolean;
	wholeWord?: boolean;
	regex?: boolean;
	preserveIndentation?: boolean;
	dryRun?: boolean;
	backup?: boolean;
}

interface EditResult {
	success: boolean;
	filePath: string;
	originalContent: string;
	newContent: string;
	changes: Array<{
		line: number;
		oldContent: string;
		newContent: string;
		type: 'replace' | 'insert' | 'delete';
	}>;
	linesChanged: number;
	backupPath?: string;
	error?: string;
}

interface InsertOptions {
	position?: 'before' | 'after' | 'at';
	targetLine?: number;
	searchPattern?: string;
	preserveIndentation?: boolean;
	addNewline?: boolean;
}

export class CodeEditor {
	/**
	 * Replace specific text in a file
	 */
	public replaceInFile(
		filePath: string,
		searchText: string,
		replaceText: string,
		options: ReplaceOptions = {},
	): EditResult {
		const {
			caseSensitive = false,
			wholeWord = false,
			regex = false,
			preserveIndentation = true,
			dryRun = false,
			backup = true,
		} = options;

		try {
			const originalContent = fs.readFileSync(filePath, 'utf8');
			const lines = originalContent.split('\n');
			const changes: EditResult['changes'] = [];
			let linesChanged = 0;
			let backupPath: string | undefined;

			// Create backup if requested
			if (backup && !dryRun) {
				backupPath = this.createBackup(filePath);
			}

			const searchRegex = this.createSearchRegex(
				searchText,
				caseSensitive,
				wholeWord,
				regex,
			);
			const newLines = lines.map((line, index) => {
				const match = line.match(searchRegex);
				if (match) {
					let newLine = line.replace(searchRegex, replaceText);

					if (preserveIndentation && match.index !== undefined) {
						const indent = line.substring(0, match.index);
						if (indent.trim() === '') {
							// Preserve the original indentation
							const replaceLines = replaceText.split('\n');
							if (replaceLines.length > 1) {
								newLine = line.replace(
									searchRegex,
									replaceLines
										.map((repLine, repIndex) =>
											repIndex === 0 ? repLine : indent + repLine,
										)
										.join('\n'),
								);
							}
						}
					}

					changes.push({
						line: index + 1,
						oldContent: line,
						newContent: newLine,
						type: 'replace',
					});
					linesChanged++;
					return newLine;
				}
				return line;
			});

			const newContent = newLines.join('\n');

			if (!dryRun && newContent !== originalContent) {
				fs.writeFileSync(filePath, newContent, 'utf8');
			}

			return {
				success: true,
				filePath,
				originalContent,
				newContent,
				changes,
				linesChanged,
				backupPath,
			};
		} catch (error) {
			return {
				success: false,
				filePath,
				originalContent: '',
				newContent: '',
				changes: [],
				linesChanged: 0,
				error: `Failed to replace in file ${filePath}: ${error}`,
			};
		}
	}

	/**
	 * Replace text in multiple files
	 */
	public replaceInMultipleFiles(
		filePaths: string[],
		searchText: string,
		replaceText: string,
		options: ReplaceOptions = {},
	): EditResult[] {
		return filePaths.map(filePath =>
			this.replaceInFile(filePath, searchText, replaceText, options),
		);
	}

	/**
	 * Insert text at specific line or after pattern
	 */
	public insertText(
		filePath: string,
		textToInsert: string,
		options: InsertOptions = {},
	): EditResult {
		const {
			position = 'at',
			targetLine,
			searchPattern,
			preserveIndentation = true,
			addNewline = true,
		} = options;

		try {
			const originalContent = fs.readFileSync(filePath, 'utf8');
			const lines = originalContent.split('\n');
			const changes: EditResult['changes'] = [];
			let insertIndex: number;

			// Determine where to insert
			if (targetLine !== undefined) {
				insertIndex = position === 'before' ? targetLine - 1 : targetLine;
				insertIndex = Math.max(0, Math.min(insertIndex, lines.length));
			} else if (searchPattern) {
				const searchRegex = new RegExp(searchPattern);
				const foundIndex = lines.findIndex(line => searchRegex.test(line));

				if (foundIndex === -1) {
					throw new Error(`Pattern "${searchPattern}" not found in file`);
				}

				insertIndex = position === 'before' ? foundIndex : foundIndex + 1;
			} else {
				insertIndex = lines.length; // Append at end
			}

			// Handle indentation
			let finalTextToInsert = textToInsert;
			if (
				preserveIndentation &&
				insertIndex > 0 &&
				insertIndex < lines.length
			) {
				const referenceLineIndex =
					position === 'before' ? insertIndex : insertIndex - 1;
				const referenceLine = lines[referenceLineIndex];
				const indent = this.extractIndentation(referenceLine);

				if (indent) {
					const insertLines = textToInsert.split('\n');
					finalTextToInsert = insertLines
						.map((line, index) =>
							index === 0 && line.trim() === '' ? line : indent + line,
						)
						.join('\n');
				}
			}

			// Add newline if requested
			if (addNewline && !finalTextToInsert.endsWith('\n')) {
				finalTextToInsert += '\n';
			}

			// Insert the text
			const newLines = [...lines];
			const insertLines = finalTextToInsert.split('\n');

			// Remove empty last line if it was added by split
			if (insertLines[insertLines.length - 1] === '') {
				insertLines.pop();
			}

			newLines.splice(insertIndex, 0, ...insertLines);

			changes.push({
				line: insertIndex + 1,
				oldContent: '',
				newContent: finalTextToInsert,
				type: 'insert',
			});

			const newContent = newLines.join('\n');
			fs.writeFileSync(filePath, newContent, 'utf8');

			return {
				success: true,
				filePath,
				originalContent,
				newContent,
				changes,
				linesChanged: insertLines.length,
			};
		} catch (error) {
			return {
				success: false,
				filePath,
				originalContent: '',
				newContent: '',
				changes: [],
				linesChanged: 0,
				error: `Failed to insert text in ${filePath}: ${error}`,
			};
		}
	}

	/**
	 * Delete lines from a file
	 */
	public deleteLines(
		filePath: string,
		startLine: number,
		endLine?: number,
	): EditResult {
		try {
			const originalContent = fs.readFileSync(filePath, 'utf8');
			const lines = originalContent.split('\n');
			const changes: EditResult['changes'] = [];

			const start = Math.max(0, startLine - 1);
			const end = endLine ? Math.min(lines.length, endLine) : start + 1;

			const deletedLines = lines.slice(start, end);
			const newLines = [...lines.slice(0, start), ...lines.slice(end)];

			deletedLines.forEach((line, index) => {
				changes.push({
					line: start + index + 1,
					oldContent: line,
					newContent: '',
					type: 'delete',
				});
			});

			const newContent = newLines.join('\n');
			fs.writeFileSync(filePath, newContent, 'utf8');

			return {
				success: true,
				filePath,
				originalContent,
				newContent,
				changes,
				linesChanged: deletedLines.length,
			};
		} catch (error) {
			return {
				success: false,
				filePath,
				originalContent: '',
				newContent: '',
				changes: [],
				linesChanged: 0,
				error: `Failed to delete lines in ${filePath}: ${error}`,
			};
		}
	}

	/**
	 * Replace specific lines in a file
	 */
	public replaceLines(
		filePath: string,
		startLine: number,
		endLine: number,
		newContent: string,
		preserveIndentation: boolean = true,
	): EditResult {
		try {
			const originalContent = fs.readFileSync(filePath, 'utf8');
			const lines = originalContent.split('\n');
			const changes: EditResult['changes'] = [];

			const start = Math.max(0, startLine - 1);
			const end = Math.min(lines.length, endLine);

			// Get indentation from the first line being replaced
			let indent = '';
			if (preserveIndentation && start < lines.length) {
				indent = this.extractIndentation(lines[start]);
			}

			// Apply indentation to new content
			const newLines = newContent
				.split('\n')
				.map((line, index) =>
					index === 0 || line.trim() === '' ? line : indent + line,
				);

			// Record changes
			for (let i = start; i < end; i++) {
				changes.push({
					line: i + 1,
					oldContent: lines[i],
					newContent: i === start ? newLines.join('\n') : '',
					type: 'replace',
				});
			}

			// Replace the lines
			const resultLines = [
				...lines.slice(0, start),
				...newLines,
				...lines.slice(end),
			];

			const finalContent = resultLines.join('\n');
			fs.writeFileSync(filePath, finalContent, 'utf8');

			return {
				success: true,
				filePath,
				originalContent,
				newContent: finalContent,
				changes,
				linesChanged: end - start,
			};
		} catch (error) {
			return {
				success: false,
				filePath,
				originalContent: '',
				newContent: '',
				changes: [],
				linesChanged: 0,
				error: `Failed to replace lines in ${filePath}: ${error}`,
			};
		}
	}

	/**
	 * Format code block with proper indentation
	 */
	public formatCodeBlock(
		code: string,
		indentLevel: number = 0,
		indentChar: string = '\t',
	): string {
		const lines = code.split('\n');
		const indent = indentChar.repeat(indentLevel);

		return lines
			.map(line => (line.trim() === '' ? line : indent + line))
			.join('\n');
	}

	/**
	 * Create a backup of the file
	 */
	private createBackup(filePath: string): string {
		const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
		const backupPath = `${filePath}.backup.${timestamp}`;

		fs.copyFileSync(filePath, backupPath);
		return backupPath;
	}

	/**
	 * Extract indentation from a line
	 */
	private extractIndentation(line: string): string {
		const match = line.match(/^(\s*)/);
		return match ? match[1] : '';
	}

	/**
	 * Create search regex with options
	 */
	private createSearchRegex(
		searchText: string,
		caseSensitive: boolean,
		wholeWord: boolean,
		isRegex: boolean,
	): RegExp {
		let pattern = searchText;

		if (!isRegex) {
			pattern = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		}

		if (wholeWord) {
			pattern = `\\b${pattern}\\b`;
		}

		const flags = caseSensitive ? 'g' : 'gi';
		return new RegExp(pattern, flags);
	}

	/**
	 * Get diff between original and new content
	 */
	public getDiff(
		original: string,
		modified: string,
	): Array<{
		line: number;
		type: 'added' | 'removed' | 'unchanged';
		content: string;
	}> {
		const originalLines = original.split('\n');
		const modifiedLines = modified.split('\n');
		const diff: Array<{
			line: number;
			type: 'added' | 'removed' | 'unchanged';
			content: string;
		}> = [];

		let origIndex = 0;
		let modIndex = 0;

		while (
			origIndex < originalLines.length ||
			modIndex < modifiedLines.length
		) {
			if (origIndex >= originalLines.length) {
				diff.push({
					line: modIndex + 1,
					type: 'added',
					content: modifiedLines[modIndex],
				});
				modIndex++;
			} else if (modIndex >= modifiedLines.length) {
				diff.push({
					line: origIndex + 1,
					type: 'removed',
					content: originalLines[origIndex],
				});
				origIndex++;
			} else if (originalLines[origIndex] === modifiedLines[modIndex]) {
				diff.push({
					line: origIndex + 1,
					type: 'unchanged',
					content: originalLines[origIndex],
				});
				origIndex++;
				modIndex++;
			} else {
				diff.push({
					line: origIndex + 1,
					type: 'removed',
					content: originalLines[origIndex],
				});
				diff.push({
					line: modIndex + 1,
					type: 'added',
					content: modifiedLines[modIndex],
				});
				origIndex++;
				modIndex++;
			}
		}

		return diff;
	}
}

export const codeEditor = new CodeEditor();
