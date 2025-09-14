import {
	tools,
	createFile,
	createDir,
	deleteFile,
	exec,
	run,
	npm,
	git,
} from './index';

/**
 * Examples demonstrating file management and terminal execution tools
 */

async function demonstrateFileManagement() {
	console.log('📁 File Management Tools Demo\n');

	// 1. Create directories
	console.log('Creating project structure...');
	const dirResults = [
		tools.createDirectory('./demo-project'),
		tools.createDirectory('./demo-project/src'),
		tools.createDirectory('./demo-project/src/components'),
		tools.createDirectory('./demo-project/src/utils'),
		tools.createDirectory('./demo-project/tests'),
	];

	dirResults.forEach(result => {
		console.log(
			`  ${result.success ? '✅' : '❌'} ${result.path} - ${
				result.details || result.error
			}`,
		);
	});

	// 2. Create multiple files at once
	console.log('\nCreating project files...');
	const files = [
		{
			path: './demo-project/package.json',
			content: JSON.stringify(
				{
					name: 'demo-project',
					version: '1.0.0',
					scripts: {build: 'tsc', start: 'node dist/index.js'},
				},
				null,
				2,
			),
		},
		{
			path: './demo-project/src/index.ts',
			content: `import { hello } from './utils/greeting';

console.log(hello('World'));`,
		},
		{
			path: './demo-project/src/utils/greeting.ts',
			content: `export function hello(name: string): string {
	return \`Hello, \${name}!\`;
}`,
		},
		{
			path: './demo-project/src/components/Button.tsx',
			content: `interface ButtonProps {
	text: string;
	onClick: () => void;
}

export function Button({ text, onClick }: ButtonProps) {
	return <button onClick={onClick}>{text}</button>;
}`,
		},
		{
			path: './demo-project/README.md',
			content: `# Demo Project

This is a demonstration project created by the agent tools.

## Features
- TypeScript configuration
- Component structure
- Utility functions
`,
		},
	];

	const fileResults = tools.createFiles(files, {createDirectories: true});
	fileResults.forEach(result => {
		console.log(
			`  ${result.success ? '✅' : '❌'} ${result.path.split('/').pop()} - ${
				result.details || result.error
			}`,
		);
	});

	// 3. Copy files
	console.log('\nCopying files...');
	const copyResult = tools.copyFile(
		'./demo-project/src/utils/greeting.ts',
		'./demo-project/src/utils/greeting.backup.ts',
		{preserveTimestamps: true},
	);
	console.log(
		`  ${copyResult.success ? '✅' : '❌'} Backup created - ${
			copyResult.details || copyResult.error
		}`,
	);

	// 4. Get file information
	console.log('\nFile information:');
	const fileInfo = tools.getFileInfo('./demo-project/package.json');
	if (fileInfo.exists) {
		console.log(
			`  📄 package.json: ${
				fileInfo.size
			} bytes, modified ${fileInfo.modified?.toLocaleDateString()}`,
		);
	}

	// 5. Create project structure from template
	console.log('\nCreating React component structure...');
	const componentStructure = {
		Header: {
			'Header.tsx': `export function Header() { return <header>My App</header>; }`,
			'Header.test.tsx': `import { Header } from './Header'; // Add tests here`,
			'Header.module.css': `.header { background: blue; }`,
		},
		Footer: {
			'Footer.tsx': `export function Footer() { return <footer>© 2024</footer>; }`,
			'Footer.test.tsx': `import { Footer } from './Footer'; // Add tests here`,
		},
	};

	const structureResults = tools.createProjectStructure(
		'./demo-project/src/components',
		componentStructure,
		{overwrite: true},
	);

	const successful = structureResults.filter(r => r.success).length;
	console.log(`  ✅ Created ${successful} files/directories`);
}

async function demonstrateTerminalExecution() {
	console.log('\n🖥️ Terminal Execution Tools Demo\n');

	// 1. System information
	console.log('System Information:');
	const sysInfo = tools.getSystemInfo();
	console.log(`  Platform: ${sysInfo.platform} (${sysInfo.arch})`);
	console.log(`  Node: ${sysInfo.node}`);
	console.log(`  NPM: ${sysInfo.npm || 'Not available'}`);
	console.log(`  Git: ${sysInfo.git || 'Not available'}`);

	// 2. Check available commands
	console.log('\nChecking available commands:');
	const commands = ['npm', 'git', 'node', 'tsc', 'python'];
	commands.forEach(cmd => {
		const available = tools.isCommandAvailable(cmd);
		console.log(`  ${available ? '✅' : '❌'} ${cmd}`);
	});

	// 3. Execute simple commands synchronously
	console.log('\nExecuting synchronous commands:');

	const nodeVersion = tools.executeSync('node --version');
	if (nodeVersion.success) {
		console.log(`  ✅ Node version: ${nodeVersion.stdout.trim()}`);
	} else {
		console.log(`  ❌ Failed to get Node version: ${nodeVersion.error}`);
	}

	// 4. Execute commands asynchronously
	console.log('\nExecuting asynchronous commands:');

	try {
		const lsResult = await tools.executeAsync('ls -la', {
			cwd: './demo-project',
		});
		if (lsResult.success) {
			console.log(`  ✅ Directory listing completed in ${lsResult.duration}ms`);
			console.log('  First few lines:');
			lsResult.stdout
				.split('\n')
				.slice(0, 5)
				.forEach(line => {
					if (line.trim()) console.log(`    ${line}`);
				});
		}
	} catch (error) {
		console.log(`  ❌ Directory listing failed: ${error}`);
	}

	// 5. Execute command sequence
	console.log('\nExecuting command sequence:');
	const commandSequence = [
		'echo "Starting build process"',
		'echo "Compiling TypeScript"',
		'echo "Build complete"',
	];

	try {
		const sequenceResults = await tools.executeSequence(commandSequence);
		sequenceResults.forEach((result, index) => {
			console.log(
				`  ${result.success ? '✅' : '❌'} Step ${
					index + 1
				}: ${result.stdout.trim()}`,
			);
		});
	} catch (error) {
		console.log(`  ❌ Sequence failed: ${error}`);
	}

	// 6. Development commands
	console.log('\nDevelopment commands demo:');

	// Change to demo project directory
	const cdResult = tools.changeDirectory('./demo-project');
	if (cdResult.success) {
		console.log(`  ✅ Changed to directory: ${cdResult.path}`);

		// Initialize npm project (if not already done)
		if (tools.fileExists('./package.json')) {
			console.log('  📦 Package.json exists, skipping npm init');

			// Show git status (will fail if not a git repo, but that's OK)
			const gitStatusResult = git.status();
			if (gitStatusResult.success) {
				console.log(
					`  📊 Git status: ${
						gitStatusResult.stdout.trim() || 'Working tree clean'
					}`,
				);
			} else {
				console.log('  📊 Not a git repository (expected)');
			}
		}

		// Go back to original directory
		const originalDir = process.cwd().replace(/[\\\/]demo-project$/, '');
		tools.changeDirectory(originalDir);
	} else {
		console.log(`  ❌ Failed to change directory: ${cdResult.error}`);
	}
}

async function demonstrateAdvancedOperations() {
	console.log('\n🔧 Advanced Operations Demo\n');

	// 1. Project scaffolding
	console.log('Creating TypeScript project structure:');

	const tsProjectStructure = {
		'tsconfig.json': JSON.stringify(
			{
				compilerOptions: {
					target: 'ES2020',
					module: 'commonjs',
					outDir: './dist',
					rootDir: './src',
					strict: true,
					esModuleInterop: true,
				},
				include: ['src/**/*'],
				exclude: ['node_modules', 'dist'],
			},
			null,
			2,
		),
		src: {
			'index.ts': `import { Calculator } from './calculator';

const calc = new Calculator();
console.log('5 + 3 =', calc.add(5, 3));`,
			'calculator.ts': `export class Calculator {
	add(a: number, b: number): number {
		return a + b;
	}

	subtract(a: number, b: number): number {
		return a - b;
	}

	multiply(a: number, b: number): number {
		return a * b;
	}

	divide(a: number, b: number): number {
		if (b === 0) throw new Error('Division by zero');
		return a / b;
	}
}`,
			types: {
				'common.ts': `export interface Config {
	appName: string;
	version: string;
	debug: boolean;
}`,
			},
		},
		tests: {
			'calculator.test.ts': `import { Calculator } from '../src/calculator';

describe('Calculator', () => {
	const calc = new Calculator();

	test('adds numbers correctly', () => {
		expect(calc.add(2, 3)).toBe(5);
	});
});`,
		},
	};

	const projectResults = tools.createProjectStructure(
		'./advanced-demo',
		tsProjectStructure,
		{overwrite: true},
	);

	const successfulFiles = projectResults.filter(r => r.success).length;
	console.log(`  ✅ Created ${successfulFiles} project files`);

	// 2. Batch file operations
	console.log('\nBatch file operations:');

	// Find all TypeScript files
	const tsFiles = tools.findFiles('./advanced-demo', '*.ts', {maxDepth: 5});
	console.log(`  📁 Found ${tsFiles.length} TypeScript files`);

	// Add license header to all TypeScript files
	const licenseHeader = `/*
 * Advanced Demo Project
 * Created by Agent Tools
 * ${new Date().toLocaleDateString()}
 */

`;

	for (const file of tsFiles) {
		const insertResult = tools.insertText(file.path, licenseHeader, {
			position: 'at',
			targetLine: 1,
		});
		if (insertResult.success) {
			console.log(`  ✅ Added license header to ${file.name}`);
		}
	}

	// 3. Command chaining with error handling
	console.log('\nCommand chaining with error handling:');

	const buildCommands = [
		'echo "=== Build Process Started ==="',
		'echo "Checking TypeScript files..."',
		// This command will fail gracefully
		'echo "Build would run: tsc --noEmit"',
		'echo "=== Build Process Complete ==="',
	];

	try {
		const buildResults = await tools.executeSequence(buildCommands, {
			cwd: './advanced-demo',
		});

		buildResults.forEach((result, index) => {
			const status = result.success ? '✅' : '❌';
			const output = result.success ? result.stdout.trim() : result.error;
			console.log(`  ${status} Step ${index + 1}: ${output}`);
		});
	} catch (error) {
		console.log(`  ❌ Build process failed: ${error}`);
	}

	// 4. Cleanup demonstration
	console.log('\nCleanup operations:');

	// Create backup before cleanup
	const backupResult = tools.copyDirectory(
		'./advanced-demo',
		'./advanced-demo-backup',
		{recursive: true, overwrite: true},
	);

	if (backupResult.success) {
		console.log(`  ✅ Backup created with ${backupResult.filesAffected} files`);

		// Clean up demo directories
		setTimeout(() => {
			console.log('\n  🧹 Cleaning up demo files...');
			tools.deleteDirectory('./demo-project', {recursive: true, force: true});
			tools.deleteDirectory('./advanced-demo', {recursive: true, force: true});
			tools.deleteDirectory('./advanced-demo-backup', {
				recursive: true,
				force: true,
			});
			console.log('  ✅ Cleanup complete');
		}, 2000);
	}
}

// Export for use in other contexts
export {
	demonstrateFileManagement,
	demonstrateTerminalExecution,
	demonstrateAdvancedOperations,
};

// Main demonstration function
export async function runAllDemonstrations() {
	console.log('🚀 Agent Tools Extended Demo\n');
	console.log(
		'Demonstrating file management and terminal execution capabilities...\n',
	);

	try {
		await demonstrateFileManagement();
		await demonstrateTerminalExecution();
		await demonstrateAdvancedOperations();

		console.log('\n🎉 All demonstrations completed successfully!');
		console.log(
			'💡 The agent now has comprehensive file and terminal management capabilities.',
		);
	} catch (error) {
		console.error('❌ Demo failed:', error);
	}
}

// Usage examples for common workflows
export const workflows = {
	// Create a new React component
	createReactComponent: (name: string, path: string = './src/components') => {
		const componentPath = `${path}/${name}`;

		return tools.createProjectStructure(componentPath, {
			[`${name}.tsx`]: `interface ${name}Props {
	// Add props here
}

export function ${name}(props: ${name}Props) {
	return (
		<div className="${name.toLowerCase()}">
			<h1>${name}</h1>
		</div>
	);
}`,
			[`${name}.module.css`]: `.${name.toLowerCase()} {
	/* Component styles */
}`,
			[`${name}.test.tsx`]: `import { render, screen } from '@testing-library/react';
import { ${name} } from './${name}';

describe('${name}', () => {
	test('renders correctly', () => {
		// Add tests here
	});
});`,
		});
	},

	// Initialize a TypeScript project
	initTypeScriptProject: async (projectName: string) => {
		const results = [];

		// Create directory structure
		results.push(tools.createDirectory(`./${projectName}`));
		results.push(tools.createDirectory(`./${projectName}/src`));
		results.push(tools.createDirectory(`./${projectName}/dist`));
		results.push(tools.createDirectory(`./${projectName}/tests`));

		// Create package.json
		const packageJson = {
			name: projectName,
			version: '1.0.0',
			main: 'dist/index.js',
			scripts: {
				build: 'tsc',
				start: 'node dist/index.js',
				dev: 'ts-node src/index.ts',
				test: 'jest',
			},
			devDependencies: {
				typescript: '^5.0.0',
				'@types/node': '^20.0.0',
				'ts-node': '^10.0.0',
			},
		};

		results.push(
			tools.createFile(
				`./${projectName}/package.json`,
				JSON.stringify(packageJson, null, 2),
			),
		);

		// Create tsconfig.json
		const tsConfig = {
			compilerOptions: {
				target: 'ES2020',
				module: 'commonjs',
				lib: ['ES2020'],
				outDir: './dist',
				rootDir: './src',
				strict: true,
				esModuleInterop: true,
				skipLibCheck: true,
				forceConsistentCasingInFileNames: true,
			},
			include: ['src/**/*'],
			exclude: ['node_modules', 'dist'],
		};

		results.push(
			tools.createFile(
				`./${projectName}/tsconfig.json`,
				JSON.stringify(tsConfig, null, 2),
			),
		);

		// Create basic source file
		results.push(
			tools.createFile(
				`./${projectName}/src/index.ts`,
				`console.log('Hello from ${projectName}!');`,
			),
		);

		// Install dependencies
		const installResult = await tools.npmInstall(undefined, {
			cwd: `./${projectName}`,
		});
		results.push(installResult);

		return results;
	},

	// Setup Git repository
	setupGitRepo: async (path: string = '.') => {
		const results = [];

		// Initialize git repository
		results.push(await tools.executeAsync('git init', {cwd: path}));

		// Create .gitignore
		const gitignoreContent = `node_modules/
dist/
build/
coverage/
*.log
.env
.DS_Store
Thumbs.db`;

		results.push(tools.createFile(`${path}/.gitignore`, gitignoreContent));

		// Initial commit
		results.push(git.add());
		results.push(git.commit('Initial commit'));

		return results;
	},
};

// Run demonstration if this file is executed directly
if (require.main === module) {
	runAllDemonstrations().catch(console.error);
}
