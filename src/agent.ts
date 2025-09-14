import {ChatGoogleGenerativeAI} from '@langchain/google-genai';
import {getApiKey} from './config.js';
import {StateGraph, Annotation, START, END} from '@langchain/langgraph';
import {HumanMessage, AIMessage, ToolMessage} from '@langchain/core/messages';
import {tool} from '@langchain/core/tools';
import {z} from 'zod';
import {tools} from './tools/index.js';
import {
	logToolCall,
	logToolResult,
	logAgentIteration,
	agentLogger,
} from './agentLogger.js';

// Initialize LLM with tool binding
const llm = new ChatGoogleGenerativeAI({
	model: 'gemini-2.0-flash',
	temperature: 0.2,
	maxRetries: 2,
	apiKey: getApiKey(),
});

// Define agent state
const AgentState = Annotation.Root({
	messages: Annotation<(HumanMessage | AIMessage | ToolMessage)[]>({
		reducer: (x, y) => x.concat(y),
		default: () => [],
	}),
	iteration: Annotation<number>({
		reducer: (x, y) => y,
		default: () => 0,
	}),
	maxIterations: Annotation<number>({
		reducer: (x, y) => y,
		default: () => 25,
	}),
});

// Convert our tools to LangChain tool format with logging
const createLangChainTool = (
	name: string,
	description: string,
	schema: any,
	func: any,
) => {
	return tool(
		async (args: any) => {
			// Log the tool call with arguments
			logToolCall(name, args);

			try {
				// Execute the original function
				const result = await func(args);

				// Log successful execution
				logToolResult(name, true);

				return result;
			} catch (error) {
				// Log error
				const errorMessage =
					error instanceof Error ? error.message : String(error);
				logToolResult(name, false, errorMessage);

				// Re-throw the error
				throw error;
			}
		},
		{
			name,
			description,
			schema,
		},
	);
};

// Define all available tools for the agent
const langchainTools = [
	// Project Analysis Tools
	createLangChainTool(
		'analyze_project',
		'Analyze the entire project structure and get comprehensive insights about the codebase',
		z.object({
			rootPath: z
				.string()
				.optional()
				.describe('Root path of the project to analyze'),
		}),
		async ({rootPath}: {rootPath?: string}) => {
			const result = await tools.analyzeProject(rootPath);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'get_project_summary',
		'Get a high-level summary of the project',
		z.object({
			rootPath: z.string().optional().describe('Root path of the project'),
		}),
		async ({rootPath}: {rootPath?: string}) => {
			const result = await tools.getProjectSummary(rootPath);
			return JSON.stringify(result, null, 2);
		},
	),

	// File Exploration Tools
	createLangChainTool(
		'explore_directory',
		'Explore and list contents of a directory',
		z.object({
			path: z.string().describe('Path to the directory to explore'),
		}),
		async ({path}: {path: string}) => {
			const result = await tools.exploreDirectory(path);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'get_file_tree',
		'Get a visual tree representation of the project structure',
		z.object({
			rootPath: z.string().describe('Root path for the tree'),
			maxDepth: z.number().optional().describe('Maximum depth to traverse'),
		}),
		async ({rootPath, maxDepth}: {rootPath: string; maxDepth?: number}) => {
			const result = await tools.getFileTree(rootPath, maxDepth);
			return result;
		},
	),

	createLangChainTool(
		'find_files',
		'Find files matching a pattern or regular expression',
		z.object({
			rootPath: z.string().describe('Root path to search from'),
			pattern: z.string().describe('Pattern or regex to match files'),
			maxDepth: z.number().optional().describe('Maximum depth to search'),
		}),
		async ({
			rootPath,
			pattern,
			maxDepth,
		}: {
			rootPath: string;
			pattern: string;
			maxDepth?: number;
		}) => {
			const result = await tools.findFiles(rootPath, pattern, {maxDepth});
			return JSON.stringify(result, null, 2);
		},
	),

	// File Content Tools
	createLangChainTool(
		'search_in_file',
		'Search for specific content within a file',
		z.object({
			filePath: z.string().describe('Path to the file to search'),
			searchTerm: z.string().describe('Term to search for'),
			caseSensitive: z.boolean().optional().describe('Case sensitive search'),
			regex: z.boolean().optional().describe('Use regex search'),
			contextLines: z.number().optional().describe('Number of context lines'),
			maxMatches: z.number().optional().describe('Maximum matches to return'),
		}),
		async ({
			filePath,
			searchTerm,
			caseSensitive,
			regex,
			contextLines,
			maxMatches,
		}: any) => {
			const result = await tools.searchInFile(filePath, searchTerm, {
				caseSensitive,
				regex,
				contextLines,
				maxMatches,
			});
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'search_in_directory',
		'Search for content across multiple files in a directory',
		z.object({
			dirPath: z.string().describe('Directory path to search'),
			searchTerm: z.string().describe('Term to search for'),
			filePattern: z.string().optional().describe('File pattern to filter'),
			caseSensitive: z.boolean().optional().describe('Case sensitive search'),
			regex: z.boolean().optional().describe('Use regex search'),
			maxResults: z.number().optional().describe('Maximum results to return'),
		}),
		async ({
			dirPath,
			searchTerm,
			filePattern,
			caseSensitive,
			regex,
			maxResults,
		}: any) => {
			const result = await tools.searchInDirectory(
				dirPath,
				searchTerm,
				filePattern,
				{
					caseSensitive,
					regex,
					maxResults,
					includeContent: true,
				},
			);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'get_file_sections',
		'Read a large file in manageable sections',
		z.object({
			filePath: z.string().describe('Path to the file'),
			sectionSize: z
				.number()
				.optional()
				.describe('Size of each section in lines'),
		}),
		async ({
			filePath,
			sectionSize,
		}: {
			filePath: string;
			sectionSize?: number;
		}) => {
			const result = await tools.getFileInSections(filePath, sectionSize);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'get_lines',
		'Get specific lines from a file',
		z.object({
			filePath: z.string().describe('Path to the file'),
			startLine: z.number().describe('Starting line number'),
			endLine: z.number().optional().describe('Ending line number'),
			includeLineNumbers: z
				.boolean()
				.optional()
				.describe('Include line numbers'),
		}),
		async ({filePath, startLine, endLine, includeLineNumbers}: any) => {
			const result = await tools.getLines(
				filePath,
				startLine,
				endLine,
				includeLineNumbers,
			);
			return JSON.stringify(result, null, 2);
		},
	),

	// Code Analysis Tools
	createLangChainTool(
		'find_functions',
		'Find function definitions in a file',
		z.object({
			filePath: z.string().describe('Path to the file'),
			functionName: z
				.string()
				.optional()
				.describe('Specific function name to find'),
		}),
		async ({
			filePath,
			functionName,
		}: {
			filePath: string;
			functionName?: string;
		}) => {
			const result = await tools.findFunctions(filePath, functionName);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'find_classes',
		'Find class definitions in a file',
		z.object({
			filePath: z.string().describe('Path to the file'),
			className: z.string().optional().describe('Specific class name to find'),
		}),
		async ({filePath, className}: {filePath: string; className?: string}) => {
			const result = await tools.findClasses(filePath, className);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'find_imports',
		'Find import statements in a file',
		z.object({
			filePath: z.string().describe('Path to the file'),
			moduleName: z
				.string()
				.optional()
				.describe('Specific module name to find'),
		}),
		async ({filePath, moduleName}: {filePath: string; moduleName?: string}) => {
			const result = await tools.findImports(filePath, moduleName);
			return JSON.stringify(result, null, 2);
		},
	),

	// Grep Tools
	createLangChainTool(
		'grep_files',
		'Perform grep-style search across files',
		z.object({
			searchPath: z.string().describe('Path to search'),
			searchTerm: z.string().describe('Term to search for'),
			caseSensitive: z.boolean().optional().describe('Case sensitive search'),
			wholeWord: z.boolean().optional().describe('Match whole words only'),
			regex: z.boolean().optional().describe('Use regex search'),
			maxResults: z.number().optional().describe('Maximum results'),
			contextLines: z.number().optional().describe('Context lines to include'),
			filePattern: z.string().optional().describe('File pattern to include'),
			excludePattern: z.string().optional().describe('Pattern to exclude'),
		}),
		async (params: any) => {
			const result = await tools.grepFiles(
				params.searchPath,
				params.searchTerm,
				params,
			);
			return JSON.stringify(result, null, 2);
		},
	),

	// File Management Tools
	createLangChainTool(
		'create_file',
		'Create a new file with content',
		z.object({
			filePath: z.string().describe('Path for the new file'),
			content: z.string().optional().describe('Content for the file'),
			encoding: z.string().optional().describe('File encoding'),
			overwrite: z.boolean().optional().describe('Overwrite if exists'),
			createDirectories: z
				.boolean()
				.optional()
				.describe('Create parent directories'),
		}),
		async (params: any) => {
			const result = await tools.createFile(
				params.filePath,
				params.content,
				params,
			);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'create_directory',
		'Create a new directory',
		z.object({
			dirPath: z.string().describe('Path for the new directory'),
			recursive: z.boolean().optional().describe('Create parent directories'),
			overwrite: z.boolean().optional().describe('Overwrite if exists'),
		}),
		async (params: any) => {
			const result = await tools.createDirectory(params.dirPath, params);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'delete_file',
		'Delete a file',
		z.object({
			filePath: z.string().describe('Path to the file to delete'),
			force: z.boolean().optional().describe('Force deletion'),
			backup: z.boolean().optional().describe('Create backup before deletion'),
		}),
		async (params: any) => {
			const result = await tools.deleteFile(params.filePath, params);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'copy_file',
		'Copy a file to another location',
		z.object({
			sourcePath: z.string().describe('Source file path'),
			destinationPath: z.string().describe('Destination file path'),
			overwrite: z.boolean().optional().describe('Overwrite if exists'),
			preserveTimestamps: z
				.boolean()
				.optional()
				.describe('Preserve file timestamps'),
		}),
		async (params: any) => {
			const result = await tools.copyFile(
				params.sourcePath,
				params.destinationPath,
				params,
			);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'move_file',
		'Move a file to another location',
		z.object({
			sourcePath: z.string().describe('Source file path'),
			destinationPath: z.string().describe('Destination file path'),
			overwrite: z.boolean().optional().describe('Overwrite if exists'),
		}),
		async (params: any) => {
			const result = await tools.moveFile(
				params.sourcePath,
				params.destinationPath,
				params,
			);
			return JSON.stringify(result, null, 2);
		},
	),

	// Code Editing Tools
	createLangChainTool(
		'replace_in_file',
		'Replace text in a file',
		z.object({
			filePath: z.string().describe('Path to the file'),
			searchText: z.string().describe('Text to search for'),
			replaceText: z.string().describe('Text to replace with'),
			caseSensitive: z.boolean().optional().describe('Case sensitive search'),
			wholeWord: z.boolean().optional().describe('Match whole words only'),
			regex: z.boolean().optional().describe('Use regex'),
			preserveIndentation: z
				.boolean()
				.optional()
				.describe('Preserve indentation'),
			dryRun: z.boolean().optional().describe('Dry run without making changes'),
		}),
		async (params: any) => {
			const result = await tools.replaceInFile(
				params.filePath,
				params.searchText,
				params.replaceText,
				params,
			);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'insert_text',
		'Insert text into a file',
		z.object({
			filePath: z.string().describe('Path to the file'),
			textToInsert: z.string().describe('Text to insert'),
			position: z
				.enum(['before', 'after', 'at'])
				.optional()
				.describe('Position to insert'),
			targetLine: z.number().optional().describe('Target line number'),
			searchPattern: z
				.string()
				.optional()
				.describe('Search pattern to find insertion point'),
			preserveIndentation: z
				.boolean()
				.optional()
				.describe('Preserve indentation'),
			addNewline: z.boolean().optional().describe('Add newline'),
		}),
		async (params: any) => {
			const result = await tools.insertText(
				params.filePath,
				params.textToInsert,
				params,
			);
			return JSON.stringify(result, null, 2);
		},
	),

	// Terminal Execution Tools
	createLangChainTool(
		'execute_command',
		'Execute a shell command synchronously',
		z.object({
			command: z.string().describe('Command to execute'),
			cwd: z.string().optional().describe('Working directory'),
			timeout: z.number().optional().describe('Timeout in milliseconds'),
			shell: z.boolean().optional().describe('Use shell'),
		}),
		async (params: any) => {
			const result = await tools.executeSync(params.command, params);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'npm_install',
		'Install npm packages',
		z.object({
			packages: z.array(z.string()).optional().describe('Packages to install'),
			cwd: z.string().optional().describe('Working directory'),
			timeout: z.number().optional().describe('Timeout in milliseconds'),
		}),
		async (params: any) => {
			const result = await tools.npmInstall(params.packages, params);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'npm_run',
		'Run npm script',
		z.object({
			script: z.string().describe('Script name to run'),
			cwd: z.string().optional().describe('Working directory'),
			timeout: z.number().optional().describe('Timeout in milliseconds'),
		}),
		async (params: any) => {
			const result = await tools.npmRun(params.script, params);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'git_status',
		'Get git status',
		z.object({
			cwd: z.string().optional().describe('Working directory'),
		}),
		async (params: any) => {
			const result = await tools.gitStatus(params);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'git_add',
		'Add files to git',
		z.object({
			files: z.array(z.string()).optional().describe('Files to add'),
			cwd: z.string().optional().describe('Working directory'),
		}),
		async (params: any) => {
			const result = await tools.gitAdd(params.files, params);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'git_commit',
		'Commit changes to git',
		z.object({
			message: z.string().describe('Commit message'),
			cwd: z.string().optional().describe('Working directory'),
		}),
		async (params: any) => {
			const result = await tools.gitCommit(params.message, params);
			return JSON.stringify(result, null, 2);
		},
	),

	createLangChainTool(
		'build_project',
		'Build the project',
		z.object({
			tool: z
				.enum(['webpack', 'vite', 'tsc', 'babel', 'npm'])
				.optional()
				.describe('Build tool to use'),
			cwd: z.string().optional().describe('Working directory'),
			timeout: z.number().optional().describe('Timeout in milliseconds'),
		}),
		async (params: any) => {
			const result = await tools.build(params.tool, params);
			return JSON.stringify(result, null, 2);
		},
	),
];

// Bind tools to LLM
const llmWithTools = llm.bindTools(langchainTools);

// System prompt for the agent
const SYSTEM_PROMPT = `You are an expert AI coding assistant with comprehensive tools for project analysis, file management, code editing, and development tasks.

REACT AGENT ARCHITECTURE:
You should follow a Reasoning-Acting-Observing cycle:

1. REASONING: Think about what you need to do and what tools might help
2. ACTION: Use the appropriate tools to gather information or make changes  
3. OBSERVATION: Analyze the results and determine next steps

AVAILABLE CAPABILITIES:
- Project Analysis: analyze_project, get_project_summary
- File Exploration: explore_directory, get_file_tree, find_files
- Content Search: search_in_file, search_in_directory, get_file_sections, get_lines
- Code Analysis: find_functions, find_classes, find_imports
- Advanced Search: grep_files with regex and context
- File Management: create_file, create_directory, delete_file, copy_file, move_file
- Code Editing: replace_in_file, insert_text
- Terminal Operations: execute_command, npm_install, npm_run, git_status, git_add, git_commit, build_project

BEST PRACTICES:
1. Always start by understanding the project structure if working with a new codebase
2. Use search and analysis tools before making modifications
3. Break complex tasks into smaller, manageable steps
4. Verify changes by examining the results
5. Use appropriate tools for the task (e.g., use grep_files for pattern matching across files)
6. Consider file dependencies and imports when making changes
7. Test changes when possible using build or run commands

TOOL USAGE STRATEGY:
- For understanding a project: analyze_project → get_file_tree → explore key directories
- For finding specific code: search_in_directory → get_lines for context → find_functions/classes
- For making changes: search to understand current code → replace_in_file or insert_text → verify changes
- For new features: analyze existing patterns → create necessary files → update imports/references

Always explain your reasoning and what you're trying to accomplish with each tool call.`;

// Agent nodes
async function reasoningNode(state: typeof AgentState.State) {
	const messages = state.messages;
	const lastMessage = messages[messages.length - 1];

	// Log the current iteration
	logAgentIteration(state.iteration + 1, state.maxIterations);

	const systemMessage = {
		role: 'system' as const,
		content: SYSTEM_PROMPT,
	};

	const response = await llmWithTools.invoke([systemMessage, ...messages]);

	return {
		messages: [response],
		iteration: state.iteration + 1,
	};
}

async function toolNode(state: typeof AgentState.State) {
	const messages = state.messages;
	const lastMessage = messages[messages.length - 1] as AIMessage;

	if (!lastMessage.tool_calls || lastMessage.tool_calls.length === 0) {
		return {messages: []};
	}

	const toolMessages: ToolMessage[] = [];

	for (const toolCall of lastMessage.tool_calls) {
		const tool = langchainTools.find(t => t.name === toolCall.name);
		if (tool) {
			try {
				const result = await tool.invoke(toolCall.args);
				toolMessages.push(
					new ToolMessage({
						content: result,
						tool_call_id: toolCall.id || '',
					}),
				);
			} catch (error) {
				toolMessages.push(
					new ToolMessage({
						content: `Error executing ${toolCall.name}: ${
							error instanceof Error ? error.message : String(error)
						}`,
						tool_call_id: toolCall.id || '',
					}),
				);
			}
		}
	}

	return {messages: toolMessages};
}

// Conditional edge function
function shouldContinue(state: typeof AgentState.State) {
	const messages = state.messages;
	const lastMessage = messages[messages.length - 1];

	// Check if we've hit the maximum iterations
	if (state.iteration >= state.maxIterations) {
		return 'end';
	}

	// Check if the last message has tool calls
	if (
		lastMessage &&
		'tool_calls' in lastMessage &&
		lastMessage.tool_calls &&
		lastMessage.tool_calls.length > 0
	) {
		return 'tools';
	}

	return 'end';
}

// Build the graph
const workflow = new StateGraph(AgentState)
	.addNode('agent', reasoningNode)
	.addNode('tools', toolNode)
	.addEdge(START, 'agent')
	.addConditionalEdges('agent', shouldContinue)
	.addEdge('tools', 'agent')
	.addEdge('agent', END);

export const agent = workflow.compile();

// Helper function to run the agent
export async function runAgent(
	input: string,
	maxIterations: number = 15,
	suppressConsoleOutput: boolean = false,
) {
	// Clear previous logs
	agentLogger.clearLogs();

	// Suppress console output if requested (for interactive mode)
	if (suppressConsoleOutput) {
		agentLogger.setEnabled(false);
	}

	if (!suppressConsoleOutput) {
		console.log(`\n🤖 Starting agent with task: "${input}"`);
		console.log(`📊 Max iterations: ${maxIterations}\n`);
	}

	const initialState = {
		messages: [new HumanMessage(input)],
		iteration: 0,
		maxIterations,
	};

	try {
		const result = await agent.invoke(initialState, {recursionLimit: 25});

		// Log completion summary
		if (!suppressConsoleOutput) {
			console.log(`\n✅ Agent completed successfully!`);
			console.log(`📈 ${agentLogger.getLogSummary()}\n`);
		}

		// Re-enable logging
		if (suppressConsoleOutput) {
			agentLogger.setEnabled(true);
		}

		return result.messages[result.messages.length - 1];
	} catch (error) {
		if (!suppressConsoleOutput) {
			console.log(`\n❌ Agent failed with error: ${error}`);
			console.log(`📊 ${agentLogger.getLogSummary()}\n`);
		}

		// Re-enable logging
		if (suppressConsoleOutput) {
			agentLogger.setEnabled(true);
		}

		throw error;
	}
}

// Export for use in other modules
export {llm, langchainTools, tools, agentLogger};
