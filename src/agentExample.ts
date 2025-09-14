import {runAgent} from './agent';

// Example usage of the LangGraph agent
async function demonstrateAgent() {
	console.log('🤖 Starting LangGraph Agent Demo...\n');

	try {
		// Example 1: Analyze the current project
		console.log('📊 Example 1: Analyzing the current project structure...');
		const result1 = await runAgent(
			'Analyze this project structure and give me a summary of what this codebase does. Focus on the main functionality and the tools available.',
			10,
		);
		console.log('Result 1:', result1.content);
		console.log('\n' + '='.repeat(50) + '\n');

		// Example 2: Find specific code patterns
		console.log(
			'🔍 Example 2: Finding all TypeScript files and their functions...',
		);
		const result2 = await runAgent(
			'Find all TypeScript files in the src directory and list the main functions and classes in each file. Focus on the tools directory.',
			10,
		);
		console.log('Result 2:', result2.content);
		console.log('\n' + '='.repeat(50) + '\n');

		// Example 3: Create a new utility file
		console.log('✨ Example 3: Creating a new utility file...');
		const result3 = await runAgent(
			'Create a new utility file called "utils.ts" in the src directory with common helper functions like debounce, throttle, and a logger function. Make sure to export all functions.',
			8,
		);
		console.log('Result 3:', result3.content);
		console.log('\n' + '='.repeat(50) + '\n');

		// Example 4: Search for specific patterns
		console.log('🔎 Example 4: Searching for import patterns...');
		const result4 = await runAgent(
			'Search for all import statements in the project that import from "@langchain" and show me which files are using LangChain components.',
			8,
		);
		console.log('Result 4:', result4.content);
	} catch (error) {
		console.error('❌ Error running agent:', error);
	}
}

// Interactive example
async function interactiveExample() {
	console.log('🎯 Interactive Agent Example\n');

	const task =
		process.argv[2] || 'Analyze this project and tell me what it does';

	console.log(`Task: ${task}\n`);
	console.log('🤖 Agent is working...\n');

	try {
		const result = await runAgent(task, 15);
		console.log('✅ Agent Response:');
		console.log(result.content);
	} catch (error) {
		console.error('❌ Error:', error);
	}
}

// Export functions for use
export {demonstrateAgent, interactiveExample};

// Run interactive example if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
	interactiveExample();
}
