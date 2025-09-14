import {spawn, exec, execSync, ChildProcess} from 'child_process';
import * as path from 'path';
import * as os from 'os';

interface CommandResult {
	success: boolean;
	command: string;
	stdout: string;
	stderr: string;
	exitCode?: number;
	duration: number;
	error?: string;
}

interface CommandOptions {
	cwd?: string;
	timeout?: number;
	env?: Record<string, string>;
	shell?: boolean;
	encoding?: BufferEncoding;
	maxBuffer?: number;
}

interface AsyncCommandOptions extends CommandOptions {
	onStdout?: (data: string) => void;
	onStderr?: (data: string) => void;
	onExit?: (code: number | null) => void;
}

interface ProcessInfo {
	pid: number;
	command: string;
	startTime: Date;
	cwd: string;
	status: 'running' | 'completed' | 'killed' | 'error';
}

export class TerminalExecutor {
	private runningProcesses: Map<
		number,
		{process: ChildProcess; info: ProcessInfo}
	> = new Map();
	private commandHistory: CommandResult[] = [];
	private readonly maxHistorySize = 100;

	/**
	 * Execute a command synchronously
	 */

	    public executeCommand(
	        command: string,
	        options: CommandOptions = {},
	    ): CommandResult {
	        return this.executeSync(command, options);
	    }
	

		/**
		 * Execute a command synchronously
		 */
	public executeSync(
		command: string,
		options: CommandOptions = {},
	): CommandResult {
		const {
			cwd = process.cwd(),
			timeout = 30000,
			env = process.env,
			encoding = 'utf8',
			maxBuffer = 1024 * 1024 * 10, // 10MB
			shell = true,
		} = options;

		const startTime = Date.now();

		try {
			const stdout = execSync(command, {
				cwd,
				timeout,
				env: {...process.env, ...env},
				encoding,
				maxBuffer,
			}) as string;

			const result: CommandResult = {
				success: true,
				command,
				stdout: stdout.toString(),
				stderr: '',
				exitCode: 0,
				duration: Date.now() - startTime,
			};

			this.addToHistory(result);
			return result;
		} catch (error: any) {
			const result: CommandResult = {
				success: false,
				command,
				stdout: error.stdout?.toString() || '',
				stderr: error.stderr?.toString() || '',
				exitCode: error.status || -1,
				duration: Date.now() - startTime,
				error: error.message,
			};

			this.addToHistory(result);
			return result;
		}
	}

	/**
	 * Execute a command asynchronously
	 */
	public async executeAsync(
		command: string,
		options: AsyncCommandOptions = {},
	): Promise<CommandResult> {
		const {
			cwd = process.cwd(),
			timeout = 60000,
			env = process.env,
			encoding = 'utf8',
			onStdout,
			onStderr,
			onExit,
			shell = true,
		} = options;

		const startTime = Date.now();
		let stdout = '';
		let stderr = '';

		return new Promise(resolve => {
			const childProcess = exec(
				command,
				{
					cwd,
					timeout,
					env: {...process.env, ...env},
					encoding,
				},
				(error: any, stdoutData: any, stderrData: any) => {
					const duration = Date.now() - startTime;

					if (error) {
						const result: CommandResult = {
							success: false,
							command,
							stdout: stdoutData || stdout,
							stderr: stderrData || stderr,
							exitCode: error.code || -1,
							duration,
							error: error.message,
						};

						this.addToHistory(result);
						resolve(result);
					} else {
						const result: CommandResult = {
							success: true,
							command,
							stdout: stdoutData || stdout,
							stderr: stderrData || stderr,
							exitCode: 0,
							duration,
						};

						this.addToHistory(result);
						resolve(result);
					}
				},
			);

			// Handle process info
			if (childProcess.pid) {
				const processInfo: ProcessInfo = {
					pid: childProcess.pid,
					command,
					startTime: new Date(),
					cwd,
					status: 'running',
				};

				this.runningProcesses.set(childProcess.pid, {
					process: childProcess,
					info: processInfo,
				});
			}

			// Handle stdout
			if (childProcess.stdout) {
				childProcess.stdout.on('data', (data: Buffer) => {
					const output = data.toString();
					stdout += output;
					if (onStdout) onStdout(output);
				});
			}

			// Handle stderr
			if (childProcess.stderr) {
				childProcess.stderr.on('data', (data: Buffer) => {
					const output = data.toString();
					stderr += output;
					if (onStderr) onStderr(output);
				});
			}

			// Handle exit
			childProcess.on('exit', code => {
				if (childProcess.pid) {
					const processEntry = this.runningProcesses.get(childProcess.pid);
					if (processEntry) {
						processEntry.info.status = 'completed';
						this.runningProcesses.delete(childProcess.pid);
					}
				}

				if (onExit) onExit(code);
			});

			childProcess.on('error', error => {
				if (childProcess.pid) {
					const processEntry = this.runningProcesses.get(childProcess.pid);
					if (processEntry) {
						processEntry.info.status = 'error';
						this.runningProcesses.delete(childProcess.pid);
					}
				}
			});
		});
	}

	/**
	 * Execute a long-running command (like servers, watch tasks)
	 */
	public executeLongRunning(
		command: string,
		options: AsyncCommandOptions = {},
	): {pid: number | undefined; process: ChildProcess} {
		const {
			cwd = process.cwd(),
			env = process.env,
			onStdout,
			onStderr,
			onExit,
			shell = true,
		} = options;

		const childProcess = spawn(command, {
			cwd,
			env: {...process.env, ...env},
			shell,
			stdio: ['pipe', 'pipe', 'pipe'],
		});

		// Handle process info
		if (childProcess.pid) {
			const processInfo: ProcessInfo = {
				pid: childProcess.pid,
				command,
				startTime: new Date(),
				cwd,
				status: 'running',
			};

			this.runningProcesses.set(childProcess.pid, {
				process: childProcess,
				info: processInfo,
			});
		}

		// Handle stdout
		if (childProcess.stdout) {
			childProcess.stdout.on('data', (data: Buffer) => {
				const output = data.toString();
				if (onStdout) onStdout(output);
			});
		}

		// Handle stderr
		if (childProcess.stderr) {
			childProcess.stderr.on('data', (data: Buffer) => {
				const output = data.toString();
				if (onStderr) onStderr(output);
			});
		}

		// Handle exit
		childProcess.on('exit', code => {
			if (childProcess.pid) {
				const processEntry = this.runningProcesses.get(childProcess.pid);
				if (processEntry) {
					processEntry.info.status = code === 0 ? 'completed' : 'error';
					this.runningProcesses.delete(childProcess.pid);
				}
			}

			if (onExit) onExit(code);
		});

		childProcess.on('error', error => {
			if (childProcess.pid) {
				const processEntry = this.runningProcesses.get(childProcess.pid);
				if (processEntry) {
					processEntry.info.status = 'error';
					this.runningProcesses.delete(childProcess.pid);
				}
			}
		});

		return {
			pid: childProcess.pid,
			process: childProcess,
		};
	}

	/**
	 * Kill a running process by PID
	 */
	public killProcess(pid: number, signal: NodeJS.Signals = 'SIGTERM'): boolean {
		try {
			const processEntry = this.runningProcesses.get(pid);
			if (processEntry) {
				processEntry.process.kill(signal);
				processEntry.info.status = 'killed';
				this.runningProcesses.delete(pid);
				return true;
			}

			// Try to kill by PID even if not in our tracking
			process.kill(pid, signal);
			return true;
		} catch (error) {
			return false;
		}
	}

	/**
	 * Get list of running processes
	 */
	public getRunningProcesses(): ProcessInfo[] {
		return Array.from(this.runningProcesses.values()).map(entry => entry.info);
	}

	/**
	 * Get command history
	 */
	public getCommandHistory(): CommandResult[] {
		return [...this.commandHistory];
	}

	/**
	 * Clear command history
	 */
	public clearHistory(): void {
		this.commandHistory = [];
	}

	/**
	 * Execute multiple commands in sequence
	 */
	public async executeSequence(
		commands: string[],
		options: CommandOptions = {},
	): Promise<CommandResult[]> {
		const results: CommandResult[] = [];

		for (const command of commands) {
			const result = await this.executeAsync(command, options);
			results.push(result);

			// Stop execution if a command fails
			if (!result.success) {
				break;
			}
		}

		return results;
	}

	/**
	 * Execute multiple commands in parallel
	 */
	public async executeParallel(
		commands: string[],
		options: AsyncCommandOptions = {},
	): Promise<CommandResult[]> {
		const promises = commands.map(command =>
			this.executeAsync(command, options),
		);
		return Promise.all(promises);
	}

	/**
	 * Check if a command is available
	 */
	public isCommandAvailable(command: string): boolean {
		try {
			const which = os.platform() === 'win32' ? 'where' : 'which';
			execSync(`${which} ${command}`, {stdio: 'ignore'});
			return true;
		} catch (error) {
			return false;
		}
	}

	/**
	 * Get system information
	 */
	public getSystemInfo(): {
		platform: string;
		arch: string;
		shell: string;
		node: string;
		npm?: string;
		git?: string;
		python?: string;
	} {
		const info = {
			platform: os.platform(),
			arch: os.arch(),
			shell: process.env.SHELL || process.env.COMSPEC || 'unknown',
			node: process.version,
		} as any;

		// Check for common tools
		const tools = ['npm', 'git', 'python', 'python3'];
		for (const tool of tools) {
			if (this.isCommandAvailable(tool)) {
				try {
					const result = this.executeSync(`${tool} --version`);
					if (result.success) {
						const version = result.stdout.trim().split('\n')[0];
						if (tool === 'python3') {
							info.python = version;
						} else {
							info[tool] = version;
						}
					}
				} catch (error) {
					// Ignore version check failures
				}
			}
		}

		return info;
	}

	/**
	 * Change working directory (affects future commands)
	 */
	public changeDirectory(newPath: string): {
		success: boolean;
		path: string;
		error?: string;
	} {
		try {
			const resolvedPath = path.resolve(newPath);
			process.chdir(resolvedPath);

			return {
				success: true,
				path: resolvedPath,
			};
		} catch (error) {
			return {
				success: false,
				path: process.cwd(),
				error: `Failed to change directory: ${error}`,
			};
		}
	}

	/**
	 * Get current working directory
	 */
	public getCurrentDirectory(): string {
		return process.cwd();
	}

	/**
	 * Execute common development commands with convenience methods
	 */
	public developmentCommands = {
		// NPM commands
		npmInstall: (packages?: string[], options: CommandOptions = {}) => {
			const cmd = packages
				? `npm install ${packages.join(' ')}`
				: 'npm install';
			return this.executeAsync(cmd, options);
		},

		npmRun: (script: string, options: CommandOptions = {}) => {
			return this.executeAsync(`npm run ${script}`, options);
		},

		npmTest: (options: CommandOptions = {}) => {
			return this.executeAsync('npm test', options);
		},

		// Git commands
		gitStatus: (options: CommandOptions = {}) => {
			return this.executeSync('git status --porcelain', options);
		},

		gitAdd: (files: string[] = ['.'], options: CommandOptions = {}) => {
			return this.executeSync(`git add ${files.join(' ')}`, options);
		},

		gitCommit: (message: string, options: CommandOptions = {}) => {
			return this.executeSync(`git commit -m "${message}"`, options);
		},

		gitPush: (
			remote = 'origin',
			branch = 'main',
			options: CommandOptions = {},
		) => {
			return this.executeAsync(`git push ${remote} ${branch}`, options);
		},

		// Build tools
		build: (
			tool: 'webpack' | 'vite' | 'tsc' | 'babel' | 'npm' = 'npm',
			options: CommandOptions = {},
		) => {
			const commands = {
				webpack: 'npx webpack',
				vite: 'npx vite build',
				tsc: 'npx tsc',
				babel: 'npx babel src --out-dir dist',
				npm: 'npm run build',
			};
			return this.executeAsync(commands[tool], options);
		},

		// Development servers
		startDevServer: (port = 3000, options: AsyncCommandOptions = {}) => {
			const commands = [
				'npm run dev',
				'npm start',
				`npx vite --port ${port}`,
				`npx webpack serve --port ${port}`,
			];

			// Try each command until one works
			for (const cmd of commands) {
				try {
					if (this.isCommandAvailable(cmd.split(' ')[0])) {
						return this.executeLongRunning(cmd, options);
					}
				} catch (error) {
					continue;
				}
			}

			throw new Error('No development server command found');
		},

		// Python commands
		pipInstall: (packages: string[], options: CommandOptions = {}) => {
			return this.executeAsync(`pip install ${packages.join(' ')}`, options);
		},

		pythonRun: (
			script: string,
			args: string[] = [],
			options: CommandOptions = {},
		) => {
			return this.executeAsync(`python ${script} ${args.join(' ')}`, options);
		},
	};

	/**
	 * Add command result to history
	 */
	private addToHistory(result: CommandResult): void {
		this.commandHistory.push(result);

		// Keep history size manageable
		if (this.commandHistory.length > this.maxHistorySize) {
			this.commandHistory.shift();
		}
	}
}

export const terminalExecutor = new TerminalExecutor();
