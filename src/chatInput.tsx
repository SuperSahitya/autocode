import React, {useState, useRef} from 'react';
import {Box, Text, useInput} from 'ink';

interface ChatInputProps {
	prompt?: string;
	onDone: (input: string) => void;
	isActive?: boolean;
}

const ChatInput: React.FC<ChatInputProps> = ({
	prompt = '>',
	onDone,
	isActive = true,
}) => {
	const [input, setInput] = useState('');
	const isActiveRef = useRef(isActive);

	// Update ref when prop changes
	isActiveRef.current = isActive;

	useInput(
		(inputKey, key) => {
			// Use ref to get current active state
			if (!isActiveRef.current) {
				return;
			}

			if (key.return) {
				if (input.trim()) {
					onDone(input.trim());
					setInput('');
				}
			} else if (key.backspace || key.delete) {
				setInput(i => i.slice(0, -1));
			} else if (inputKey.length === 1) {
				setInput(i => i + inputKey);
			}
		},
		{isActive: true}, // Always active but we control it manually
	);

	return (
		<Box>
			<Text>
				{prompt} {input}
			</Text>
		</Box>
	);
};

export default ChatInput;
