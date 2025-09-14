#!/usr/bin/env node
import {render} from 'ink';
import meow from 'meow';
import App from './app.js';
import React from 'react';

const cli = meow(
	`
		Usage
		  $ autocode

		Options
			--name  Your name

		Examples
		  $ autocode --name=Jane
		  Hello, Jane
	`,
	{
		importMeta: import.meta,
	},
);

render(<App />);
