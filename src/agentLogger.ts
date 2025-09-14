// Logging utility for agent tool calls
interface LogEntry {
	timestamp: Date;
	toolName: string;
	action: string;
	details: string;
}

class AgentLogger {
	private logs: LogEntry[] = [];
	private isEnabled: boolean = true;
	private uiCallback: ((message: string) => void) | null = null;

	setEnabled(enabled: boolean) {
		this.isEnabled = enabled;
	}

	setUICallback(callback: ((message: string) => void) | null) {
		this.uiCallback = callback;
	}

	log(toolName: string, action: string, details: string) {
		if (!this.isEnabled) return;

		const entry: LogEntry = {
			timestamp: new Date(),
			toolName,
			action,
			details,
		};

		this.logs.push(entry);

		// Limit log history to prevent memory issues
		if (this.logs.length > 100) {
			this.logs = this.logs.slice(-50);
		}

		// Only output to console if enabled
		if (this.isEnabled) {
			// Format and print the log entry
			const timeStr = entry.timestamp.toLocaleTimeString();
			const coloredToolName = `\x1b[36m[${toolName}]\x1b[0m`; // Cyan
			const coloredAction = `\x1b[33m${action}\x1b[0m`; // Yellow

			const logMessage = `🔧 ${timeStr} ${coloredToolName} ${coloredAction}: ${details}`;
			console.log(logMessage);
		}

		// If UI callback is set, also send to UI (but limit frequency)
		if (this.uiCallback && this.logs.length % 5 === 0) {
			const uiMessage = `🔧 [${toolName}] ${action}: ${details}`;
			this.uiCallback(uiMessage);
		}
	}

	// Format arguments for logging with appropriate truncation
	formatArgs(toolName: string, args: any): string {
		try {
			// Tools that should have their content truncated
			const contentTruncationTools = [
				'replace_in_file',
				'insert_text',
				'create_file',
			];

			// Tools that should show simple descriptions
			const simplificationTools = [
				'search_in_file',
				'search_in_directory',
				'get_file_sections',
				'get_lines',
			];

			if (contentTruncationTools.includes(toolName)) {
				const simplified: any = {...args};

				// Truncate long content fields
				if (simplified.content && simplified.content.length > 100) {
					simplified.content =
						simplified.content.substring(0, 100) + '...[truncated]';
				}
				if (simplified.textToInsert && simplified.textToInsert.length > 100) {
					simplified.textToInsert =
						simplified.textToInsert.substring(0, 100) + '...[truncated]';
				}
				if (simplified.replaceText && simplified.replaceText.length > 100) {
					simplified.replaceText =
						simplified.replaceText.substring(0, 100) + '...[truncated]';
				}
				if (simplified.searchText && simplified.searchText.length > 100) {
					simplified.searchText =
						simplified.searchText.substring(0, 100) + '...[truncated]';
				}

				return JSON.stringify(simplified, null, 2);
			}

			if (simplificationTools.includes(toolName)) {
				const key = Object.keys(args)[0];
				const value = args[key];

				if (typeof value === 'string' && value.length > 50) {
					return `${key}: "${value.substring(0, 50)}..."`;
				}
			}

			// For command execution, show the actual command
			if (toolName === 'execute_command') {
				return `command: "${args.command}"${args.cwd ? ` in ${args.cwd}` : ''}`;
			}

			// For npm operations
			if (toolName === 'npm_install' && args.packages) {
				return `packages: [${args.packages.join(', ')}]`;
			}
			if (toolName === 'npm_run') {
				return `script: "${args.script}"`;
			}

			// For git operations
			if (toolName.startsWith('git_')) {
				if (args.message) return `message: "${args.message}"`;
				if (args.files) return `files: [${args.files.join(', ')}]`;
				return args.cwd ? `in ${args.cwd}` : 'current directory';
			}

			// For file operations
			if (toolName.includes('file') || toolName.includes('directory')) {
				const paths = [];
				if (args.filePath) paths.push(`file: ${args.filePath}`);
				if (args.dirPath) paths.push(`dir: ${args.dirPath}`);
				if (args.path) paths.push(`path: ${args.path}`);
				if (args.sourcePath) paths.push(`from: ${args.sourcePath}`);
				if (args.destinationPath) paths.push(`to: ${args.destinationPath}`);

				if (paths.length > 0) return paths.join(', ');
			}

			// For search operations
			if (
				toolName.includes('search') ||
				toolName.includes('find') ||
				toolName.includes('grep')
			) {
				const parts = [];
				if (args.searchTerm) parts.push(`term: "${args.searchTerm}"`);
				if (args.pattern) parts.push(`pattern: "${args.pattern}"`);
				if (args.filePath) parts.push(`in: ${args.filePath}`);
				if (args.dirPath) parts.push(`in: ${args.dirPath}`);
				if (args.searchPath) parts.push(`in: ${args.searchPath}`);

				if (parts.length > 0) return parts.join(', ');
			}

			// Default: show all args but truncate if too long
			const argsStr = JSON.stringify(args);
			return argsStr.length > 200 ? argsStr.substring(0, 200) + '...' : argsStr;
		} catch (error) {
			return `[Error formatting args: ${error}]`;
		}
	}

	getLogs(): LogEntry[] {
		return [...this.logs];
	}

	clearLogs() {
		this.logs = [];
	}

	getLogSummary(): string {
		if (this.logs.length === 0) return 'No tool calls made';

		const toolCounts: Record<string, number> = {};
		this.logs.forEach(log => {
			toolCounts[log.toolName] = (toolCounts[log.toolName] || 0) + 1;
		});

		const summary = Object.entries(toolCounts)
			.map(([tool, count]) => `${tool}: ${count}`)
			.join(', ');

		return `Tool calls: ${this.logs.length} (${summary})`;
	}
}

// Global logger instance
export const agentLogger = new AgentLogger();

// Convenience functions
export const logToolCall = (toolName: string, args: any) => {
	const details = agentLogger.formatArgs(toolName, args);
	agentLogger.log(toolName, 'EXECUTING', details);
};

export const logToolResult = (
	toolName: string,
	success: boolean,
	message?: string,
) => {
	const action = success ? 'SUCCESS' : 'ERROR';
	agentLogger.log(toolName, action, message || '');
};

export const logAgentThinking = (thought: string) => {
	agentLogger.log('AGENT', 'THINKING', thought);
};

export const logAgentIteration = (iteration: number, maxIterations: number) => {
	agentLogger.log('AGENT', 'ITERATION', `${iteration}/${maxIterations}`);
};
