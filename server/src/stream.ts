import path from "node:path";
import {spawn} from "node:child_process";
import { PassThrough } from 'node:stream';
import readline from 'node:readline';
import express from "express";
import fs from "fs-extra";
import ansiHtml from "ansi-html";
import {logger} from "./logger.ts";
import conf from "../conf.ts";
import { gadgetConfigurations, wikiConfigurations } from "../../gadget-conf.ts";

const router = express.Router();

router.get('/stream', async (req, res) => {
	const {code, gadget, wiki} = req.query as { code: string, gadget: string, wiki: string };

	res.writeHead(200, {
		"Connection": "keep-alive",
		"Cache-Control": "no-cache",
		"Content-Type": "text/event-stream",
	});

	res.on('close', () => {
		logger.info(`Client closed the connection`);
		res.end();
	});

	// Set up PassThrough stream and readline interface
	const pass = new PassThrough();
	const rl = readline.createInterface({ input: pass });

	rl.on('line', (line) => {
		// Use ansiHtml to convert ANSI escape codes used for terminal coloring to HTML styles.
		// Note: ansiHtml does not support all chalk colors or options.
		res.write(`data: ${JSON.stringify(ansiHtml(line))}\n\n`);
	});
	rl.on('close', () => {
		res.end();
	});

	function output(content: string) {
		pass.write(content);
	}
	function outputSuccess() {
		output('\nend:success\n');
		pass.end();
	}
	function outputFailure(content) {
		output(content);
		output('\nend:failure\n');
		pass.end();
	}

	const gadgetConf = gadgetConfigurations[gadget];
	const wikiConf = wikiConfigurations[wiki];
	if (!gadgetConf) {
		return outputFailure('ERROR: Unknown gadget. Deployment not supported.');
	}
	if (!wikiConf) {
		return outputFailure('ERROR: Unknown wiki. Deployment not supported');
	}
	if (!gadgetConf.wikis.includes(wiki)) {
		return outputFailure(`ERROR: Deployment of ${gadget} to ${wikiConf.name} is not supported.`);
	}

	const repoPath = path.resolve(import.meta.dirname, '../../repos', gadget);
	if (!await fs.exists(repoPath)) {
		return outputFailure(`ERROR: Could not find repo in internal storage. Please check if ~/www/js/repos/${gadget} exists.`);
	}

	let tokenResponse;
	try {
		tokenResponse = await fetch(conf.restApiUrl + '/oauth2/access_token', {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: new URLSearchParams({
				grant_type: 'authorization_code',
				client_id: conf.clientId,
				client_secret: conf.clientSecret,
				code: code,
				redirect_uri: conf.redirectUrl,
			}).toString(),
		});
		if (!tokenResponse.ok) {
			outputFailure(`ERROR: Failed to fetch access token. Status: ${tokenResponse.status}: ${tokenResponse.statusText}`);
			logger.error('Error in access_token fetch: ', await tokenResponse.json());
			return;
		}
	} catch (err) {
		outputFailure(`ERROR: Network error while fetching access token: ${err.message}`);
		logger.error('Network error while fetching access token');
		logger.error(err.stack);
		return;
	}
	const tokenData = await tokenResponse.json();
	if (!tokenData.access_token) {
		logger.error(`No access_token in response: ${JSON.stringify(tokenData)}`);
		return outputFailure(`ERROR: No access_token in response: ${JSON.stringify(tokenData)}`);
	}

	const env = {
		...process.env,
		// For colorized logging
		FORCE_COLOR: 'true',
		// Use the node.js version from home directory, instead of the container default which is too outdated
		PATH: `${process.env.HOME}/bin:${process.env.PATH}`,
		// Enable scripts to know they're running in the deployment service
		IN_DEPLOY_SERVICE: '1',
		// API URL of the site being deployed to
		API_URL: wikiConf.apiUrl,
	};

	async function runCommand(cmd: string, args: string[], label: string, envOverrides: Record<string, string> = {}) {
		return new Promise<void>((resolve, reject) => {
			const proc = spawn(cmd, args, { cwd: repoPath, env: {...env, ...envOverrides} });
			output(`\n${'='.repeat(80)}\n$ ${cmd} ${args.join(' ')}\n`);
			proc.stdout.setEncoding('utf8').on('data', output);
			proc.stderr.setEncoding('utf8').on('data', output);
			proc.on('close', code => {
				if (code !== 0) {
					output(`ERROR: ${label} failed with exit code ${code}\n`);
					reject(new Error(`${label} failed`));
				} else {
					resolve();
				}
			});
			proc.on('error', err => {
				output(`ERROR: ${label} process error: ${err.message}\n`);
				reject(err);
			});
		});
	}

	const lockFile = path.resolve(import.meta.dirname, '../../lockfiles', gadget + '.deploy.lock');
	let lockAcquired = false;
	try {
		// Check if the lock file exists and is less than 5 minutes old.
		if (await fs.pathExists(lockFile) && (await fs.stat(lockFile)).mtimeMs > Date.now() - 1000 * 60 * 5) {
			logger.warn(`Lock file ${lockFile} exists. Skipping deployment.`);
			return outputFailure('ERROR: Deployment already in progress. Please try again later.');
		}
		await fs.outputFile(lockFile, '1');
		lockAcquired = true;
		if (!process.env.DEPLOY_CURRENT_BRANCH) {
			await runCommand('git', ['checkout', gadgetConf.branch], 'git checkout');
		}
		await runCommand('git', ['pull', '--ff-only', 'origin', gadgetConf.branch], 'git pull');
		await runCommand('npm', ['install', '--no-save', '--prefer-offline', '--no-audit'], 'npm install');

		if (gadgetConf.buildCommand) {
			const [program, ...args] = gadgetConf.buildCommand.split(' ');
			await runCommand(program, args, 'build script');
		}
		
		const [program, ...args] = gadgetConf.deployCommand.split(' ');
		await runCommand(program, args, 'deploy script', {
			// The OAuth access token is exposed only to the deployment script
			ACCESS_TOKEN: tokenData.access_token,
		});
		outputSuccess();
	} catch (e) {
		outputFailure(`Aborted: ${e.message}`);
	} finally {
		if (lockAcquired) {
			await fs.remove(lockFile);
		}
	}
});

export default router;
