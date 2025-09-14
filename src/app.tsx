import React, {useState} from 'react';
import {Text, Box, useApp, useInput} from 'ink';
import {getApiKey, setApiKey, CONFIG_PATH} from './config.js';

const ASCII = [
	'             _                      _   ',
	'            | |                    | |   ',
	'  __ _ _   _| |_ ___   ___ ___   __| | ___ ',
	' / _` | | | | __/ _ \\ / __/ _ \\ / _` |/ _ \\',
	'| (_| | |_| | || (_) | (_| (_) | (_| |  __/',
	' \\__,_|\\__,_|\\__\\___/ \\___\\___/ \\__,_|\\___|',
].join('\n');

export default function App() {
	const [apiKey, setApiKeyState] = useState(() => getApiKey());
	const [input, setInput] = useState('');
	const [showPrompt, setShowPrompt] = useState(!apiKey);
	const {exit} = useApp();

	useInput((inputKey, key) => {
		if (!showPrompt) return;
		if (key.return) {
			if (input.trim()) {
				setApiKey(input.trim());
				setApiKeyState(input.trim());
				setShowPrompt(false);
			}
		} else if (key.backspace || key.delete) {
			setInput(i => i.slice(0, -1));
		} else if (inputKey.length === 1) {
			setInput(i => i + inputKey);
		}
	});

	return (
		<Box flexDirection="column">
			<Text color="cyan">{ASCII}</Text>
			{!apiKey && showPrompt && (
				<>
					<Text>Enter your API key: {input}</Text>
					<Text dimColor>
						(It will be saved to{' '}
						<Text underline color="blue">
							{CONFIG_PATH}
						</Text>
						)
					</Text>
				</>
			)}
			{apiKey && (
				<Text color="green">
					API key loaded from{' '}
					<Text underline color="blue">
						{CONFIG_PATH}
					</Text>
					. Ready!
				</Text>
			)}
		</Box>
	);
}
