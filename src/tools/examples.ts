import {tools, analyze, explore, search, grep, replace} from './index';

/**
 * Example usage of the agent tools
 * These examples show how an AI agent can use the tools to understand and modify codebases
 */

async function demonstrateTools() {
	console.log('🔍 Agent Tools Demonstration\n');

	// 1. Project Analysis
	console.log('📊 Analyzing project structure...');
	const projectInfo = analyze();
	console.log(`Project: ${projectInfo.name} (${projectInfo.type})`);
	console.log(`Technologies: ${projectInfo.technologies.join(', ')}`);
	console.log(
		`Files: ${projectInfo.structure.keyFiles.length} key files, ${
			Object.keys(projectInfo.dependencies.production).length
		} dependencies\n`,
	);

	// 2. Get project summary
	const summary = tools.getProjectSummary();
	console.log('📋 Project Summary:');
	console.log(summary.split('\n').slice(0, 20).join('\n') + '...\n'); // Show first 20 lines

	// 3. Explore directory structure
	console.log('🗂️ Directory structure:');
	const files = explore('./src');
	console.log(`Found ${files.length} items in src directory`);
	files.slice(0, 5).forEach(file => {
		console.log(`  ${file.type === 'directory' ? '📁' : '📄'} ${file.name}`);
	});
	console.log('');

	// 4. Search for specific patterns
	console.log('🔎 Searching for function definitions...');
	const functionResults = search(
		'./src',
		'function\\s+\\w+',
		'.*\\.(ts|tsx)$',
		{
			regex: true,
			maxResults: 5,
			includeContent: true,
		},
	);
	functionResults.forEach(result => {
		console.log(
			`  Found ${result.totalMatches} matches in ${result.file
				.split('/')
				.pop()}`,
		);
	});
	console.log('');

	// 5. Find all TODO comments
	console.log('📝 Finding TODO comments...');
	const todos = tools.findTodos('./src');
	if (todos.length > 0) {
		todos.slice(0, 3).forEach(todo => {
			console.log(`  ${todo.file}:${todo.line} - ${todo.match}`);
		});
	} else {
		console.log('  No TODO comments found');
	}
	console.log('');

	// 6. Analyze specific files
	console.log('🔍 Analyzing agent.ts file...');
	try {
		const agentFile = './src/agent.ts';
		const sections = tools.getFileInSections(agentFile, 20);
		console.log(`  File has ${sections.length} sections of ~20 lines each`);

		const imports = tools.findImports(agentFile);
		console.log(`  Found ${imports.length} import statements`);

		const functions = tools.findFunctions(agentFile);
		console.log(`  Found ${functions.length} function definitions`);
	} catch (error) {
		console.log(`  Could not analyze agent.ts: ${error}`);
	}
	console.log('');

	// 7. Search within specific file
	console.log('📖 Searching within package.json...');
	try {
		const packageSearch = tools.searchInFile('./package.json', 'dependencies', {
			contextLines: 3,
		});
		console.log(`  Found ${packageSearch.length} matches for 'dependencies'`);
	} catch (error) {
		console.log(`  Could not search package.json: ${error}`);
	}
	console.log('');

	// 8. Get file context (demonstrate reading specific lines)
	console.log('📄 Getting context from package.json around line 15...');
	try {
		const context = tools.getLineContext('./package.json', 15, 3);
		console.log(
			`  Lines ${context.lineNumbers.start}-${context.lineNumbers.end}:`,
		);
		console.log(
			`    Target (${context.lineNumbers.target}): ${context.target}`,
		);
	} catch (error) {
		console.log(`  Could not get context: ${error}`);
	}
	console.log('');

	// 9. Demonstrate code formatting
	console.log('✨ Code formatting example:');
	const exampleCode = `if (condition) {
console.log('test');
return true;
}`;
	const formatted = tools.formatCodeBlock(exampleCode, 2, '  ');
	console.log('  Formatted with 2 levels of indentation:');
	console.log(formatted);
	console.log('');

	// 10. Show project file tree
	console.log('🌳 Project file tree:');
	const tree = tools.getFileTree('.', 2);
	console.log(tree);

	console.log('\n✅ Tool demonstration complete!');
	console.log(
		'💡 These tools provide comprehensive project analysis and modification capabilities for AI agents.',
	);
}

// Export for use in other contexts
export {demonstrateTools};

// Run demonstration if this file is executed directly
if (require.main === module) {
	demonstrateTools().catch(console.error);
}

// Example tool combinations for common agent tasks:

/**
 * Task: Find and replace a deprecated function across all files
 */
export function findAndReplaceDeprecatedFunction(
	oldFunction: string,
	newFunction: string,
) {
	console.log(
		`🔄 Replacing ${oldFunction} with ${newFunction} across project...`,
	);

	// 1. Find all usages
	const usages = search('.', oldFunction, '.*\\.(ts|tsx|js|jsx)$', {
		caseSensitive: true,
		maxResults: 100,
	});

	console.log(`Found ${usages.length} files containing '${oldFunction}'`);

	// 2. Replace in each file
	const filesToUpdate = usages.map(usage => usage.file);
	const results = tools.replaceInMultipleFiles(
		filesToUpdate,
		oldFunction,
		newFunction,
		{backup: true, preserveIndentation: true},
	);

	// 3. Report results
	const successful = results.filter(r => r.success);
	const failed = results.filter(r => !r.success);

	console.log(`✅ Successfully updated ${successful.length} files`);
	if (failed.length > 0) {
		console.log(`❌ Failed to update ${failed.length} files:`);
		failed.forEach(f => console.log(`  ${f.filePath}: ${f.error}`));
	}

	return {successful: successful.length, failed: failed.length};
}

/**
 * Task: Add a new import to all files that use a specific pattern
 */
export function addImportToMatchingFiles(
	searchPattern: string,
	importStatement: string,
) {
	console.log(`📥 Adding import to files matching pattern: ${searchPattern}`);

	// 1. Find files that match the pattern
	const matches = search('.', searchPattern, '.*\\.(ts|tsx|js|jsx)$', {
		regex: true,
		maxResults: 50,
	});

	// 2. Add import to each file
	const results = matches.map(match => {
		return tools.insertText(match.file, importStatement, {
			position: 'after',
			searchPattern: '^import.*from.*[\'"];?$',
			addNewline: true,
		});
	});

	const successful = results.filter(r => r.success);
	console.log(`✅ Added import to ${successful.length} files`);

	return successful.length;
}

/**
 * Task: Analyze and report code quality metrics
 */
export function analyzeCodeQuality() {
	console.log('📈 Analyzing code quality...');

	const todos = tools.findTodos('.');
	const tsFiles = tools.findFiles('.', /\.tsx?$/, {maxDepth: 10});
	const jsFiles = tools.findFiles('.', /\.jsx?$/, {maxDepth: 10});

	// Find potential issues
	const consoleLogs = search('.', 'console\\.log', '.*\\.(ts|tsx|js|jsx)$', {
		regex: true,
		maxResults: 100,
	});

	const projectInfo = analyze();

	return {
		summary: {
			totalTypeScriptFiles: tsFiles.length,
			totalJavaScriptFiles: jsFiles.length,
			todosCount: todos.length,
			consoleLogsCount: consoleLogs.reduce(
				(sum, file) => sum + file.totalMatches,
				0,
			),
			projectType: projectInfo.type,
			technologies: projectInfo.technologies,
		},
		todos: todos.slice(0, 10), // First 10 TODOs
		consoleLogs: consoleLogs.slice(0, 5), // First 5 files with console.log
	};
}
