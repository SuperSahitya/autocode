import React, {useEffect, useState} from 'react';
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

interface APIKeyInputCheckProps {
	onDone: (key: string) => void;
	focus: boolean;
	apiKey?: string;
}

export default function APIKeyInputCheck({
	onDone,
	focus,
	apiKey: propApiKey,
}: APIKeyInputCheckProps) {
	const [apiKey, setApiKeyState] = useState(() => propApiKey || getApiKey());
	const [input, setInput] = useState('');
	const [showPrompt, setShowPrompt] = useState(!apiKey);
	const {exit} = useApp();

	useEffect(() => {
		if (apiKey && !showPrompt) {
			onDone(apiKey);
		}
	}, [apiKey, showPrompt, onDone]);

	useInput(
		(inputKey, key) => {
			if (!focus || !showPrompt) return;
			if (key.return) {
				if (input.trim()) {
					setApiKey(input.trim());
					setApiKeyState(input.trim());
					setShowPrompt(false);
					onDone(input.trim());
				}
			} else if (key.backspace || key.delete) {
				setInput(i => i.slice(0, -1));
			} else if (inputKey.length === 1) {
				setInput(i => i + inputKey);
			}
		},
		{isActive: focus && showPrompt},
	);

	return (
		<Box flexDirection="column">
			<Text color="cyan">{ASCII}</Text>
			{!apiKey && showPrompt && (
				<>
					<Text dimColor>
						(It will be saved to{' '}
						<Text underline color="blue">
							{CONFIG_PATH}
						</Text>
						)
					</Text>
					<Text>Enter your API key: {input}</Text>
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
