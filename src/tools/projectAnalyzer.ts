import * as fs from 'fs';
import * as path from 'path';
import {fileExplorer} from './fileExplorer.js';
import {fileGrepper} from './fileGrepper.js';
import {fileSearcher} from './fileSearcher.js';
import {codeEditor} from './codeEditor.js';

interface ProjectInfo {
	name: string;
	type: 'typescript' | 'javascript' | 'python' | 'java' | 'mixed' | 'unknown';
	technologies: string[];
	structure: {
		directories: string[];
		keyFiles: string[];
		configFiles: string[];
	};
	dependencies: {
		production: Record<string, string>;
		development: Record<string, string>;
	};
	scripts: Record<string, string>;
	description?: string;
}

export class ProjectAnalyzer {
	/**
	 * Analyze the entire project structure and return comprehensive information
	 */
	public analyzeProject(rootPath: string = process.cwd()): ProjectInfo {
		const structure = fileExplorer.exploreProject(rootPath);
		const projectName = path.basename(rootPath);

		// Detect project type and technologies
		const type = this.detectProjectType(structure.files);
		const technologies = this.detectTechnologies(structure.files);

		// Analyze key files
		const keyFiles = this.findKeyFiles(structure.files);
		const configFiles = this.findConfigFiles(structure.files);

		// Read package.json if exists
		const packageJsonPath = path.join(rootPath, 'package.json');
		let dependencies = {production: {}, development: {}};
		let scripts = {};
		let description = '';

		if (fs.existsSync(packageJsonPath)) {
			try {
				const packageJson = JSON.parse(
					fs.readFileSync(packageJsonPath, 'utf8'),
				);
				dependencies = {
					production: packageJson.dependencies || {},
					development: packageJson.devDependencies || {},
				};
				scripts = packageJson.scripts || {};
				description = packageJson.description || '';
			} catch (error) {
				console.warn('Failed to parse package.json:', error);
			}
		}

		return {
			name: projectName,
			type,
			technologies,
			structure: {
				directories: structure.directories.map(d => d.name),
				keyFiles: keyFiles.map(f => f.name),
				configFiles: configFiles.map(f => f.name),
			},
			dependencies,
			scripts,
			description,
		};
	}

	/**
	 * Get a comprehensive summary of the project
	 */
	public getProjectSummary(rootPath: string = process.cwd()): string {
		const projectInfo = this.analyzeProject(rootPath);
		const structure = fileExplorer.exploreProject(rootPath);

		let summary = `# Project Analysis: ${projectInfo.name}\n\n`;

		if (projectInfo.description) {
			summary += `**Description:** ${projectInfo.description}\n\n`;
		}

		summary += `**Project Type:** ${projectInfo.type}\n`;
		summary += `**Technologies:** ${projectInfo.technologies.join(', ')}\n`;
		summary += `**Total Files:** ${structure.totalFiles}\n`;
		summary += `**Total Directories:** ${structure.totalDirectories}\n\n`;

		// File structure
		summary += `## Project Structure\n\n`;
		summary += '```\n';
		summary += fileExplorer.getFileTree(rootPath, 3);
		summary += '\n```\n\n';

		// Key files
		if (projectInfo.structure.keyFiles.length > 0) {
			summary += `## Key Files\n`;
			projectInfo.structure.keyFiles.forEach(file => {
				summary += `- ${file}\n`;
			});
			summary += '\n';
		}

		// Configuration files
		if (projectInfo.structure.configFiles.length > 0) {
			summary += `## Configuration Files\n`;
			projectInfo.structure.configFiles.forEach(file => {
				summary += `- ${file}\n`;
			});
			summary += '\n';
		}

		// Dependencies
		const prodDeps = Object.keys(projectInfo.dependencies.production);
		const devDeps = Object.keys(projectInfo.dependencies.development);

		if (prodDeps.length > 0) {
			summary += `## Production Dependencies (${prodDeps.length})\n`;
			prodDeps.slice(0, 10).forEach(dep => {
				summary += `- ${dep}: ${projectInfo.dependencies.production[dep]}\n`;
			});
			if (prodDeps.length > 10) {
				summary += `- ... and ${prodDeps.length - 10} more\n`;
			}
			summary += '\n';
		}

		if (devDeps.length > 0) {
			summary += `## Development Dependencies (${devDeps.length})\n`;
			devDeps.slice(0, 10).forEach(dep => {
				summary += `- ${dep}: ${projectInfo.dependencies.development[dep]}\n`;
			});
			if (devDeps.length > 10) {
				summary += `- ... and ${devDeps.length - 10} more\n`;
			}
			summary += '\n';
		}

		// Scripts
		const scriptNames = Object.keys(projectInfo.scripts);
		if (scriptNames.length > 0) {
			summary += `## Available Scripts\n`;
			scriptNames.forEach(script => {
				summary += `- \`${script}\`: ${projectInfo.scripts[script]}\n`;
			});
		}

		return summary;
	}

	/**
	 * Find all TODO/FIXME comments in the project
	 */
	public findProjectTodos(rootPath: string = process.cwd()): Array<{
		file: string;
		line: number;
		type: 'TODO' | 'FIXME' | 'HACK' | 'NOTE' | 'BUG';
		message: string;
		context: string[];
	}> {
		const todoResults = fileGrepper.findTodos(rootPath);

		return todoResults.map(result => ({
			file: path.relative(rootPath, result.file),
			line: result.line,
			type: this.extractTodoType(result.match),
			message: this.extractTodoMessage(result.match),
			context: [...result.context.before, ...result.context.after],
		}));
	}

	/**
	 * Search for specific patterns across the project
	 */
	public searchProject(
		searchTerm: string,
		rootPath: string = process.cwd(),
		options: {
			fileTypes?: string[];
			caseSensitive?: boolean;
			regex?: boolean;
			maxResults?: number;
		} = {},
	): Array<{
		file: string;
		matches: Array<{
			line: number;
			column: number;
			match: string;
			context: string;
		}>;
	}> {
		const {
			fileTypes = ['ts', 'js', 'tsx', 'jsx', 'py', 'java'],
			caseSensitive = false,
			regex = false,
			maxResults = 100,
		} = options;

		const filePattern = `.*\\.(${fileTypes.join('|')})$`;
		const results = fileSearcher.searchInDirectory(
			rootPath,
			searchTerm,
			filePattern,
			{
				caseSensitive,
				regex,
				maxResults,
				includeContent: true,
			},
		);

		return results.map(result => ({
			file: path.relative(rootPath, result.file),
			matches: result.matches.map(match => ({
				line: match.line,
				column: match.column,
				match: match.match,
				context: match.fullLine,
			})),
		}));
	}

	private detectProjectType(
		files: Array<{name: string; extension?: string}>,
	): ProjectInfo['type'] {
		const extensions = files.map(f => f.extension).filter(Boolean);
		const hasTypeScript = extensions.some(ext =>
			['.ts', '.tsx'].includes(ext!),
		);
		const hasJavaScript = extensions.some(ext =>
			['.js', '.jsx'].includes(ext!),
		);
		const hasPython = extensions.some(ext => ext === '.py');
		const hasJava = extensions.some(ext => ext === '.java');

		const typeCount = [hasTypeScript, hasJavaScript, hasPython, hasJava].filter(
			Boolean,
		).length;

		if (typeCount > 1) return 'mixed';
		if (hasTypeScript) return 'typescript';
		if (hasJavaScript) return 'javascript';
		if (hasPython) return 'python';
		if (hasJava) return 'java';

		return 'unknown';
	}

	private detectTechnologies(
		files: Array<{name: string; extension?: string}>,
	): string[] {
		const technologies: string[] = [];
		const fileNames = files.map(f => f.name);
		const extensions = files.map(f => f.extension).filter(Boolean);

		// Frontend frameworks
		if (
			fileNames.some(name => name.includes('react') || name === 'package.json')
		) {
			if (extensions.some(ext => ['.tsx', '.jsx'].includes(ext!))) {
				technologies.push('React');
			}
		}
		if (
			fileNames.includes('next.config.js') ||
			fileNames.includes('next.config.ts')
		) {
			technologies.push('Next.js');
		}
		if (fileNames.includes('vue.config.js') || extensions.includes('.vue')) {
			technologies.push('Vue.js');
		}
		if (fileNames.includes('angular.json')) {
			technologies.push('Angular');
		}

		// Build tools
		if (fileNames.includes('webpack.config.js')) technologies.push('Webpack');
		if (
			fileNames.includes('vite.config.js') ||
			fileNames.includes('vite.config.ts')
		)
			technologies.push('Vite');
		if (fileNames.includes('rollup.config.js')) technologies.push('Rollup');

		// Backend frameworks
		if (
			fileNames.includes('requirements.txt') ||
			fileNames.includes('Pipfile')
		) {
			technologies.push('Python');
		}
		if (fileNames.includes('pom.xml') || fileNames.includes('build.gradle')) {
			technologies.push('Java');
		}

		// Databases
		if (fileNames.some(name => name.includes('prisma')))
			technologies.push('Prisma');
		if (fileNames.includes('schema.sql') || fileNames.includes('migrations'))
			technologies.push('SQL');

		// Testing
		if (
			fileNames.some(name => name.includes('test') || name.includes('spec'))
		) {
			technologies.push('Testing');
		}

		// TypeScript
		if (extensions.includes('.ts') || extensions.includes('.tsx')) {
			technologies.push('TypeScript');
		}

		return [...new Set(technologies)];
	}

	private findKeyFiles(
		files: Array<{name: string; path: string}>,
	): Array<{name: string; path: string}> {
		const keyFilePatterns = [
			'index.',
			'main.',
			'app.',
			'server.',
			'client.',
			'entry.',
			'start.',
		];

		return files.filter(file =>
			keyFilePatterns.some(pattern =>
				file.name.toLowerCase().startsWith(pattern),
			),
		);
	}

	private findConfigFiles(
		files: Array<{name: string; path: string}>,
	): Array<{name: string; path: string}> {
		const configPatterns = [
			'package.json',
			'tsconfig.json',
			'babel.config.',
			'webpack.config.',
			'vite.config.',
			'next.config.',
			'eslint',
			'prettier',
			'.env',
			'docker',
			'requirements.txt',
			'Pipfile',
			'pom.xml',
			'build.gradle',
		];

		return files.filter(file =>
			configPatterns.some(pattern =>
				file.name.toLowerCase().includes(pattern.toLowerCase()),
			),
		);
	}

	private extractTodoType(
		match: string,
	): 'TODO' | 'FIXME' | 'HACK' | 'NOTE' | 'BUG' {
		const upperMatch = match.toUpperCase();
		if (upperMatch.includes('TODO')) return 'TODO';
		if (upperMatch.includes('FIXME')) return 'FIXME';
		if (upperMatch.includes('HACK')) return 'HACK';
		if (upperMatch.includes('NOTE')) return 'NOTE';
		if (upperMatch.includes('BUG')) return 'BUG';
		return 'TODO';
	}

	private extractTodoMessage(match: string): string {
		const colonIndex = match.indexOf(':');
		return colonIndex > -1
			? match.substring(colonIndex + 1).trim()
			: match.trim();
	}
}

export const projectAnalyzer = new ProjectAnalyzer();
