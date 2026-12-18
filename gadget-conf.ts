interface GadgetConfiguration {
	name: string
	branch: string
	branchUrl: string
	instructions?: string[]
	credentialsFilePath: string
	buildCommand?: string
	deployCommand: string
	wikis: Array<keyof typeof wikiConfigurations>
}
interface WikiConfiguration {
	name: string
	apiUrl: string
}

export const gadgetConfigurations: Record<string, GadgetConfiguration> = {
	'twinkle': {
		name: 'Twinkle',
		branch: 'master',
		branchUrl: 'https://github.com/wikimedia-gadgets/twinkle/commits/master',
		instructions: [],
		credentialsFilePath: 'scripts/credentials.json',
		deployCommand: 'npm run deploy:cd',
		wikis: [ 'testwiki', 'enwiki' ],
	},
	'afc-helper': {
		name: 'AfC helper',
		branch: 'master',
		branchUrl: 'https://github.com/wikimedia-gadgets/afc-helper/commits/master',
		instructions: [],
		credentialsFilePath: 'scripts/credentials.json',
		deployCommand: 'npm run deploy',
		wikis: [ 'testwiki', 'enwiki' ],
	},
	'c-helper': {
		name: 'C-helper',
		branch: 'main',
		branchUrl: 'https://gitlab.wikimedia.org/spartanarbinger/c-helper-codex-version/-/tree/main',
		instructions: [],
		credentialsFilePath: 'scripts/credentials.json',
		deployCommand: 'npm run deploy:cd',
		wikis: [ 'testwiki','frwiki'],
	},
	'xfdcloser': {
        name: 'XFDcloser',
        branch: 'master',
        branchUrl: 'https://github.com/wikimedia-gadgets/xfdcloser/commits/master',
        instructions: [],
        credentialsFilePath: 'scripts/credentials.json',
        deployCommand: 'npm run deploy',
        wikis: ['testwiki', 'enwiki']
    },
	'shortdesc-helper': {
		name: 'Shortdesc helper',
		branch: 'master',
		branchUrl: 'https://github.com/wikimedia-gadgets/shortdesc-helper/commits/master',
		instructions: [],
		credentialsFilePath: 'scripts/credentials.json',
		deployCommand: 'npm run deploy',
		wikis: [ 'testwiki', 'enwiki' ],
	},
	'popups': {
		name: 'Popups',
		branch: 'master',
		branchUrl: 'https://github.com/wikimedia-gadgets/popups/commits/master',
		instructions: [],
		credentialsFilePath: 'scripts/credentials.json',
		deployCommand: 'npm run deploy',
		wikis: [ 'testwiki', 'enwiki' ],
	},
}

export const wikiConfigurations: Record<string, WikiConfiguration> = {
	'testwiki': {
		name: 'Test Wikipedia',
		apiUrl: 'https://test.wikipedia.org/w/api.php',
	},
	'enwiki': {
		name: 'English Wikipedia',
		apiUrl: 'https://en.wikipedia.org/w/api.php',
	},
	'frwiki': {
		name: 'French Wikipedia',
		apiUrl: 'https://fr.wikipedia.org/w/api.php',
	},
	'localhost': {
		name: 'Localhost',
		apiUrl: 'http://localhost:4000/api.php',
	},
}
