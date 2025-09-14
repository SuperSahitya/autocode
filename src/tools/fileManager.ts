import * as fs from 'fs';
import * as path from 'path';

interface FileOperationResult {
	success: boolean;
	path: string;
	operation: 'create' | 'delete' | 'copy' | 'move';
	error?: string;
	details?: string;
}

interface DirectoryOperationResult {
	success: boolean;
	path: string;
	operation: 'create' | 'delete' | 'copy' | 'move';
	error?: string;
	filesAffected?: number;
	details?: string;
}

interface CreateFileOptions {
	content?: string;
	encoding?: BufferEncoding;
	overwrite?: boolean;
	createDirectories?: boolean;
}

interface CreateDirectoryOptions {
	recursive?: boolean;
	overwrite?: boolean;
}

interface DeleteOptions {
	recursive?: boolean;
	force?: boolean;
	backup?: boolean;
}

interface CopyOptions {
	overwrite?: boolean;
	preserveTimestamps?: boolean;
	recursive?: boolean;
}

export class FileManager {
	/**
	 * Create a new file with content
	 */
	public createFile(
		filePath: string,
		content: string = '',
		options: CreateFileOptions = {},
	): FileOperationResult {
		const {
			encoding = 'utf8',
			overwrite = false,
			createDirectories = true,
		} = options;

		try {
			// Check if file already exists
			if (fs.existsSync(filePath) && !overwrite) {
				return {
					success: false,
					path: filePath,
					operation: 'create',
					error: 'File already exists. Set overwrite: true to replace it.',
				};
			}

			// Create directory structure if needed
			if (createDirectories) {
				const directory = path.dirname(filePath);
				if (!fs.existsSync(directory)) {
					fs.mkdirSync(directory, {recursive: true});
				}
			}

			// Write the file
			fs.writeFileSync(filePath, content, encoding);

			return {
				success: true,
				path: filePath,
				operation: 'create',
				details: `Created file with ${content.length} characters`,
			};
		} catch (error) {
			return {
				success: false,
				path: filePath,
				operation: 'create',
				error: `Failed to create file: ${error}`,
			};
		}
	}

	/**
	 * Create multiple files at once
	 */
	public createFiles(
		files: Array<{path: string; content?: string}>,
		options: CreateFileOptions = {},
	): FileOperationResult[] {
		return files.map(file =>
			this.createFile(file.path, file.content || '', options),
		);
	}

	/**
	 * Create a directory
	 */
	public createDirectory(
		dirPath: string,
		options: CreateDirectoryOptions = {},
	): DirectoryOperationResult {
		const {recursive = true, overwrite = false} = options;

		try {
			// Check if directory already exists
			if (fs.existsSync(dirPath)) {
				if (!overwrite) {
					return {
						success: false,
						path: dirPath,
						operation: 'create',
						error: 'Directory already exists. Set overwrite: true to proceed.',
					};
				}

				if (!fs.statSync(dirPath).isDirectory()) {
					return {
						success: false,
						path: dirPath,
						operation: 'create',
						error: 'Path exists but is not a directory',
					};
				}
			}

			// Create directory
			if (!fs.existsSync(dirPath)) {
				fs.mkdirSync(dirPath, {recursive});
			}

			return {
				success: true,
				path: dirPath,
				operation: 'create',
				details: recursive
					? 'Created directory (recursive)'
					: 'Created directory',
			};
		} catch (error) {
			return {
				success: false,
				path: dirPath,
				operation: 'create',
				error: `Failed to create directory: ${error}`,
			};
		}
	}

	/**
	 * Delete a file
	 */
	public deleteFile(
		filePath: string,
		options: DeleteOptions = {},
	): FileOperationResult {
		const {force = false, backup = false} = options;

		try {
			// Check if file exists
			if (!fs.existsSync(filePath)) {
				return {
					success: false,
					path: filePath,
					operation: 'delete',
					error: 'File does not exist',
				};
			}

			// Verify it's a file
			if (!fs.statSync(filePath).isFile()) {
				return {
					success: false,
					path: filePath,
					operation: 'delete',
					error: 'Path is not a file. Use deleteDirectory for directories.',
				};
			}

			// Create backup if requested
			let backupPath: string | undefined;
			if (backup) {
				const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
				backupPath = `${filePath}.backup.${timestamp}`;
				fs.copyFileSync(filePath, backupPath);
			}

			// Delete the file
			fs.unlinkSync(filePath);

			return {
				success: true,
				path: filePath,
				operation: 'delete',
				details: backup
					? `File deleted, backup created at ${backupPath}`
					: 'File deleted',
			};
		} catch (error) {
			return {
				success: false,
				path: filePath,
				operation: 'delete',
				error: `Failed to delete file: ${error}`,
			};
		}
	}

	/**
	 * Delete a directory
	 */
	public deleteDirectory(
		dirPath: string,
		options: DeleteOptions = {},
	): DirectoryOperationResult {
		const {recursive = false, force = false, backup = false} = options;

		try {
			// Check if directory exists
			if (!fs.existsSync(dirPath)) {
				return {
					success: false,
					path: dirPath,
					operation: 'delete',
					error: 'Directory does not exist',
				};
			}

			// Verify it's a directory
			if (!fs.statSync(dirPath).isDirectory()) {
				return {
					success: false,
					path: dirPath,
					operation: 'delete',
					error: 'Path is not a directory. Use deleteFile for files.',
				};
			}

			// Count files for reporting
			let filesAffected = 0;
			if (recursive) {
				filesAffected = this.countFilesRecursive(dirPath);
			} else {
				const items = fs.readdirSync(dirPath);
				if (items.length > 0 && !force) {
					return {
						success: false,
						path: dirPath,
						operation: 'delete',
						error: 'Directory is not empty. Use recursive: true or force: true',
					};
				}
				filesAffected = items.length;
			}

			// Create backup if requested
			let backupPath: string | undefined;
			if (backup && recursive) {
				const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
				backupPath = `${dirPath}.backup.${timestamp}`;
				this.copyDirectory(dirPath, backupPath, {recursive: true});
			}

			// Delete the directory
			if (recursive) {
				fs.rmSync(dirPath, {recursive: true, force});
			} else {
				fs.rmdirSync(dirPath);
			}

			return {
				success: true,
				path: dirPath,
				operation: 'delete',
				filesAffected,
				details: backup
					? `Directory deleted, backup created at ${backupPath}`
					: 'Directory deleted',
			};
		} catch (error) {
			return {
				success: false,
				path: dirPath,
				operation: 'delete',
				error: `Failed to delete directory: ${error}`,
			};
		}
	}

	/**
	 * Copy a file
	 */
	public copyFile(
		sourcePath: string,
		destinationPath: string,
		options: CopyOptions = {},
	): FileOperationResult {
		const {overwrite = false, preserveTimestamps = true} = options;

		try {
			// Check source exists
			if (!fs.existsSync(sourcePath)) {
				return {
					success: false,
					path: sourcePath,
					operation: 'copy',
					error: 'Source file does not exist',
				};
			}

			// Check if source is a file
			if (!fs.statSync(sourcePath).isFile()) {
				return {
					success: false,
					path: sourcePath,
					operation: 'copy',
					error: 'Source is not a file. Use copyDirectory for directories.',
				};
			}

			// Check if destination exists
			if (fs.existsSync(destinationPath) && !overwrite) {
				return {
					success: false,
					path: destinationPath,
					operation: 'copy',
					error:
						'Destination file already exists. Set overwrite: true to replace it.',
				};
			}

			// Create destination directory if needed
			const destDir = path.dirname(destinationPath);
			if (!fs.existsSync(destDir)) {
				fs.mkdirSync(destDir, {recursive: true});
			}

			// Copy the file
			fs.copyFileSync(sourcePath, destinationPath);

			// Preserve timestamps if requested
			if (preserveTimestamps) {
				const stats = fs.statSync(sourcePath);
				fs.utimesSync(destinationPath, stats.atime, stats.mtime);
			}

			return {
				success: true,
				path: destinationPath,
				operation: 'copy',
				details: `File copied from ${sourcePath}`,
			};
		} catch (error) {
			return {
				success: false,
				path: destinationPath,
				operation: 'copy',
				error: `Failed to copy file: ${error}`,
			};
		}
	}

	/**
	 * Copy a directory
	 */
	public copyDirectory(
		sourcePath: string,
		destinationPath: string,
		options: CopyOptions = {},
	): DirectoryOperationResult {
		const {overwrite = false, recursive = true} = options;

		try {
			// Check source exists and is directory
			if (!fs.existsSync(sourcePath)) {
				return {
					success: false,
					path: sourcePath,
					operation: 'copy',
					error: 'Source directory does not exist',
				};
			}

			if (!fs.statSync(sourcePath).isDirectory()) {
				return {
					success: false,
					path: sourcePath,
					operation: 'copy',
					error: 'Source is not a directory',
				};
			}

			// Check if destination exists
			if (fs.existsSync(destinationPath) && !overwrite) {
				return {
					success: false,
					path: destinationPath,
					operation: 'copy',
					error:
						'Destination directory already exists. Set overwrite: true to replace it.',
				};
			}

			// Create destination directory
			if (!fs.existsSync(destinationPath)) {
				fs.mkdirSync(destinationPath, {recursive: true});
			}

			let filesAffected = 0;

			if (recursive) {
				filesAffected = this.copyDirectoryRecursive(
					sourcePath,
					destinationPath,
					options,
				);
			} else {
				// Copy only immediate files
				const items = fs.readdirSync(sourcePath);
				for (const item of items) {
					const sourcItemPath = path.join(sourcePath, item);
					const destItemPath = path.join(destinationPath, item);

					if (fs.statSync(sourcItemPath).isFile()) {
						this.copyFile(sourcItemPath, destItemPath, options);
						filesAffected++;
					}
				}
			}

			return {
				success: true,
				path: destinationPath,
				operation: 'copy',
				filesAffected,
				details: `Directory copied from ${sourcePath}`,
			};
		} catch (error) {
			return {
				success: false,
				path: destinationPath,
				operation: 'copy',
				error: `Failed to copy directory: ${error}`,
			};
		}
	}

	/**
	 * Move/rename a file or directory
	 */
	public move(
		sourcePath: string,
		destinationPath: string,
		options: {overwrite?: boolean} = {},
	): FileOperationResult | DirectoryOperationResult {
		const {overwrite = false} = options;

		try {
			// Check source exists
			if (!fs.existsSync(sourcePath)) {
				return {
					success: false,
					path: sourcePath,
					operation: 'move',
					error: 'Source does not exist',
				};
			}

			// Check if destination exists
			if (fs.existsSync(destinationPath) && !overwrite) {
				return {
					success: false,
					path: destinationPath,
					operation: 'move',
					error:
						'Destination already exists. Set overwrite: true to replace it.',
				};
			}

			const isDirectory = fs.statSync(sourcePath).isDirectory();
			let filesAffected = 0;

			if (isDirectory) {
				filesAffected = this.countFilesRecursive(sourcePath);
			}

			// Create destination directory if needed
			const destDir = path.dirname(destinationPath);
			if (!fs.existsSync(destDir)) {
				fs.mkdirSync(destDir, {recursive: true});
			}

			// Move the file/directory
			fs.renameSync(sourcePath, destinationPath);

			const result = {
				success: true,
				path: destinationPath,
				operation: 'move' as const,
				details: `Moved from ${sourcePath}`,
			};

			if (isDirectory) {
				return {...result, filesAffected} as DirectoryOperationResult;
			} else {
				return result as FileOperationResult;
			}
		} catch (error) {
			return {
				success: false,
				path: destinationPath,
				operation: 'move',
				error: `Failed to move: ${error}`,
			};
		}
	}

	/**
	 * Check if a path exists
	 */
	public exists(filePath: string): boolean {
		return fs.existsSync(filePath);
	}

	/**
	 * Get file or directory information
	 */
	public getInfo(filePath: string): {
		exists: boolean;
		isFile?: boolean;
		isDirectory?: boolean;
		size?: number;
		created?: Date;
		modified?: Date;
		permissions?: string;
	} {
		if (!fs.existsSync(filePath)) {
			return {exists: false};
		}

		try {
			const stats = fs.statSync(filePath);
			return {
				exists: true,
				isFile: stats.isFile(),
				isDirectory: stats.isDirectory(),
				size: stats.size,
				created: stats.birthtime,
				modified: stats.mtime,
				permissions: stats.mode.toString(8),
			};
		} catch (error) {
			return {exists: true};
		}
	}

	/**
	 * Create a project structure from a template
	 */
	public createProjectStructure(
		basePath: string,
		structure: Record<string, string | Record<string, any>>,
		options: {overwrite?: boolean} = {},
	): Array<FileOperationResult | DirectoryOperationResult> {
		const results: Array<FileOperationResult | DirectoryOperationResult> = [];

		const createFromStructure = (
			currentPath: string,
			currentStructure: Record<string, any>,
		) => {
			for (const [name, content] of Object.entries(currentStructure)) {
				const itemPath = path.join(currentPath, name);

				if (typeof content === 'string') {
					// It's a file
					const result = this.createFile(itemPath, content, {
						overwrite: options.overwrite,
						createDirectories: true,
					});
					results.push(result);
				} else if (typeof content === 'object' && content !== null) {
					// It's a directory
					const dirResult = this.createDirectory(itemPath, {
						recursive: true,
						overwrite: options.overwrite,
					});
					results.push(dirResult);

					// Recursively create contents
					createFromStructure(itemPath, content);
				}
			}
		};

		createFromStructure(basePath, structure);
		return results;
	}

	/**
	 * Helper: Copy directory recursively
	 */
	private copyDirectoryRecursive(
		sourcePath: string,
		destinationPath: string,
		options: CopyOptions,
	): number {
		let filesAffected = 0;
		const items = fs.readdirSync(sourcePath);

		for (const item of items) {
			const sourceItemPath = path.join(sourcePath, item);
			const destItemPath = path.join(destinationPath, item);
			const stats = fs.statSync(sourceItemPath);

			if (stats.isDirectory()) {
				fs.mkdirSync(destItemPath, {recursive: true});
				filesAffected += this.copyDirectoryRecursive(
					sourceItemPath,
					destItemPath,
					options,
				);
			} else {
				this.copyFile(sourceItemPath, destItemPath, options);
				filesAffected++;
			}
		}

		return filesAffected;
	}

	/**
	 * Helper: Count files recursively
	 */
	private countFilesRecursive(dirPath: string): number {
		let count = 0;
		const items = fs.readdirSync(dirPath);

		for (const item of items) {
			const itemPath = path.join(dirPath, item);
			const stats = fs.statSync(itemPath);

			if (stats.isDirectory()) {
				count += this.countFilesRecursive(itemPath);
			} else {
				count++;
			}
		}

		return count;
	}
}

export const fileManager = new FileManager();
