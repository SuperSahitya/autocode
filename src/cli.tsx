#!/usr/bin/env node
import {render} from 'ink';
import meow from 'meow';
import App from './app.js';
import React from 'react';
import {runAgent} from './agent.js';

const cli = meow(
	`
		Usage
		  $ autocode [task]

		Options
			--interactive, -i  Start interactive mode
			--max-iterations   Maximum iterations for the agent (default: 15)

		Examples
		  $ autocode "Analyze this project structure"
		  $ autocode --interactive
		  $ autocode "Create a new utility file" --max-iterations=10
	`,
	{
		importMeta: import.meta,
		flags: {
			interactive: {
				type: 'boolean',
				shortFlag: 'i',
				default: false,
			},
			maxIterations: {
				type: 'number',
				default: 15,
			},
		},
	},
);

// If a task is provided as argument, run the agent directly
if (cli.input.length > 0) {
	const task = cli.input.join(' ');
	const maxIterations = cli.flags.maxIterations;

	console.log(`🤖 Running agent with task: "${task}"`);
	console.log(`📊 Max iterations: ${maxIterations}\n`);

	runAgent(task, maxIterations)
		.then(result => {
			console.log('✅ Agent Response:');
			console.log('='.repeat(50));
			console.log(result.content);
			console.log('='.repeat(50));
		})
		.catch(error => {
			console.error('❌ Error:', error);
			process.exit(1);
		});
} else {
	// Start interactive mode
	render(<App />);
}
