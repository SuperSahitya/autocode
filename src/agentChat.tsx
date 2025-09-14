import {Box, Text} from 'ink';
import React, {useState} from 'react';
import ChatInput from './chatInput.js';
import {runAgent, agentLogger} from './agent.js';

type ChatType =
	| 'ai'
	| 'cmd'
	| 'prompt'
	| 'steps'
	| 'error'
	| 'thinking'
	| 'tool';

interface ChatItem {
	type: ChatType;
	content: string;
}

interface AgentChatProps {
	onDone: () => void;
	focus: boolean;
	apiKey?: string;
}

const AgentChat = ({onDone, focus, apiKey}: AgentChatProps) => {
	const [chats, setChats] = useState<ChatItem[]>([]);
	const [isProcessing, setIsProcessing] = useState(false);

	const handleInputDone = async (input: string) => {
		if (isProcessing) return;
		if (!input.trim()) return;

		// Add user input to chat
		setChats(prev => [...prev, {type: 'prompt', content: input}]);

		// Show thinking state
		setIsProcessing(true);
		setChats(prev => [
			...prev,
			{type: 'thinking', content: 'Agent is thinking and planning...'},
		]);

		// Set up UI callback to capture tool logs (commented out for now to fix input issue)
		// agentLogger.setUICallback((toolMessage: string) => {
		// 	setChats(prev => {
		// 		// Remove thinking message and add tool log
		// 		const withoutThinking = prev.filter(chat => chat.type !== 'thinking');
		// 		return [
		// 			...withoutThinking,
		// 			{type: 'tool', content: toolMessage},
		// 			{type: 'thinking', content: 'Agent is working...'},
		// 		];
		// 	});
		// });

		try {
			// Run the LangGraph agent with suppressConsoleOutput=true to prevent logs appearing above UI
			const result = await runAgent(input, 15, true);

			// Remove thinking message and add result
			setChats(prev => {
				const withoutThinking = prev.filter(chat => chat.type !== 'thinking');
				return [
					...withoutThinking,
					{type: 'ai', content: String(result.content)},
				];
			});
		} catch (error) {
			// Remove thinking message and add error
			setChats(prev => {
				const withoutThinking = prev.filter(chat => chat.type !== 'thinking');
				return [
					...withoutThinking,
					{
						type: 'error',
						content: `Error: ${
							error instanceof Error ? error.message : String(error)
						}`,
					},
				];
			});
		} finally {
			setIsProcessing(false);
		}
	};

	const getMessageColor = (type: ChatType) => {
		switch (type) {
			case 'ai':
				return 'green';
			case 'error':
				return 'red';
			case 'thinking':
				return 'yellow';
			case 'prompt':
				return 'blue';
			case 'cmd':
				return 'cyan';
			case 'steps':
				return 'magenta';
			case 'tool':
				return 'cyan';
			default:
				return 'white';
		}
	};

	const getMessagePrefix = (type: ChatType) => {
		switch (type) {
			case 'ai':
				return '🤖 [AI] ';
			case 'error':
				return '❌ [Error] ';
			case 'thinking':
				return '🤔 [Agent] ';
			case 'prompt':
				return '👤 [You] ';
			case 'cmd':
				return '💻 [CMD] ';
			case 'steps':
				return '📋 [Steps] ';
			case 'tool':
				return '';
			default:
				return '';
		}
	};

	return (
		<Box flexDirection="column">
			<Text color="green" bold>
				🚀 LangGraph Agent Ready
			</Text>

			<Text dimColor>
				Type your coding task, question, or request. The agent has access to
				comprehensive tools for:
			</Text>
			<Text dimColor>
				• Project analysis & file exploration • Code search & analysis
			</Text>
			<Text dimColor>
				• File management & code editing • Terminal operations & development
				tasks
			</Text>
			<Text> </Text>

			{chats.length === 0 && (
				<Text dimColor italic>
					💡 Try: "Analyze this project structure" or "Find all TODO comments"
				</Text>
			)}

			{chats.map((chat, idx) => (
				<Box key={idx} marginBottom={chat.type === 'ai' ? 1 : 0}>
					<Text color={getMessageColor(chat.type)}>
						{getMessagePrefix(chat.type)}
						{chat.content}
					</Text>
				</Box>
			))}

			{/* Always render ChatInput but control its active state */}
			{focus && apiKey && (
				<ChatInput
					prompt={isProcessing ? 'Agent is working...' : 'You:'}
					onDone={handleInputDone}
					isActive={!isProcessing}
				/>
			)}

			{!apiKey && <Text color="red">❌ API key required to use the agent</Text>}
		</Box>
	);
};

export default AgentChat;
