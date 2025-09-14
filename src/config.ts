import fs from 'fs';
import os from 'os';
import path from 'path';

const CONFIG_PATH = path.join(os.homedir(), '.autocode-config.json');

export function getApiKey(): string | undefined {
	if (!fs.existsSync(CONFIG_PATH)) return undefined;
	try {
		const data = fs.readFileSync(CONFIG_PATH, 'utf8');
		const config = JSON.parse(data);
		return config.apiKey;
	} catch {
		return undefined;
	}
}

export function setApiKey(apiKey: string) {
	const config = {apiKey};
	fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf8');
}

export {CONFIG_PATH};
