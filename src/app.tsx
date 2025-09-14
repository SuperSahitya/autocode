import React, {useState} from 'react';
import {Box, Text, useApp} from 'ink';
import APIKeyInputCheck from './keyInput.js';
import AgentChat from './agentChat.js';

const App = () => {
	const {exit} = useApp();
	const [apiKey, setApiKey] = useState('');
	const [inputFocus, setInputFocus] = useState<'apikey' | 'chat'>('apikey');

	const handleApiKeyDone = (key: string) => {
		setApiKey(key);
		setInputFocus('chat');
	};

	const handleChatDone = () => {
		exit();
	};

	return (
		<Box flexDirection="column">
			<APIKeyInputCheck
				onDone={handleApiKeyDone}
				focus={inputFocus === 'apikey'}
				apiKey={apiKey}
			/>
			{apiKey && (
				<AgentChat
					onDone={handleChatDone}
					focus={inputFocus === 'chat'}
					apiKey={apiKey}
				/>
			)}
		</Box>
	);
};

export default App;
