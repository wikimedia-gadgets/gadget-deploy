# Gadget Deploy

A web application for deploying MediaWiki gadgets from git repos to Wikimedia wikis using OAuth with real-time streaming of deployment status.

## User guide

### How to deploy a gadget?

1. Access the application at **https://gadget-deploy.toolforge.org**
2. Select a gadget from the available options (see below)
3. Choose a target wiki from the available options
4. Authenticate using OAuth
5. Monitor the deployment in through the output logs streamed from Toolforge

### How to configure a gadget for deployment?

Currently supported gadgets:

- **Twinkle**: https://github.com/wikimedia-gadgets/twinkle
- **AfC Helper**: https://github.com/wikimedia-gadgets/afc-helper

Steps to add a new gadget:
1. Create deployment script for the gadget. Ideally, use node.js. It should read the API url of the wiki and an OAuth 2 access token from environment variables and use them to do the deployment. The following environment variables are exposed to the script:
```sh
API_URL=""            // API url of the wiki, eg. https://en.wikipedia.org/w/api.php
ACCESS_TOKEN=""       // OAuth 2 access token
IN_DEPLOY_SERVICE=1   // Allows the script to know it's running inside the deployment service
FORCE_COLOR=true      // Allows the script to use colorized logging
```
Check afc-helper's [deploy.js](https://github.com/wikimedia-gadgets/afc-helper/blob/master/scripts/deploy.js) for an example. The script must not prompt for any user input.

2. Raise a PR to add an entry in `gadget-conf.ts`:
```typescript
export const gadgetConfigurations = {
    'new-gadget': {
        name: 'New Gadget',
        branch: 'main',
        branchUrl: 'https://github.com/user/repo/commits/main',
        instructions: [],
        buildCommand: '', // Optional
        deployCommand: 'npm run deploy',
        wikis: ['testwiki', 'enwiki']
    },
    // ... existing gadgets
}
```

3. Clone the gadget's git repo on the Toolforge project:
```bash
ssh toolforge
become gadget-deploy
cd ~/www/js/repos
git clone https://github.com/user/gadget-123.git gadget-123 
```

The key used in gadget-conf.ts should match the name of the cloned directory.

## Project structure

```
gadget-deploy/
├── client/                 # React-based frontend for initiating deployments
├── server/                 # Node.js backend using Express.js
├── repos/                  # Gadget repositories (git-ignored)
│   ├── twinkle/
│   ├── afc-helper/
│   └── (other gadgets) 
├── gadget-conf.ts          # Gadget and wiki configurations
└── package.json            # Root package.json
```

## Setting up and testing locally 

### 1. Prerequisites

- Node.js 24+
- A local MediaWiki instance (for testing), with Extension:OAuth installed.

Install dependencies:

```bash
npm install
```

### 2. Configuration

Create `server/conf.ts` by copying the template configuration file:

```bash
cp server/conf.template.ts server/conf.ts
```

Edit it with your OAuth credentials and settings:

```typescript
export default {
    // REST API url of the central wiki (metawiki for Wikimedia cluster)
    restApiUrl: 'http://localhost:4000/rest.php',
   
    // The frontend url of the project (https://gadget-deploy.toolforge.org in production)
    redirectUrl: 'http://localhost:3000',
    
    // OAuth consumer credentials 
    clientId: 'your_oauth_client_id',
    clientSecret: 'your_oauth_client_secret',
};
```

### 3. OAuth consumer registration

To test locally, you'll need to register an OAuth consumer in your MediaWiki instance:

1. **Install [OAuth extension](https://www.mediawiki.org/wiki/Extension:OAuth)** in your MediaWiki instance
2. **Create a new OAuth consumer**:
   - Go to `Special:OAuthConsumerRegistration`
   - Set redirect URL to: `http://localhost:3000`
   - Ignore the warning about redirect URL not having a path 
   - Note down the `client_id` and `client_secret`
3. **Update your `server/conf.ts`** with the credentials

### 4. Clone gadget repositories

The deployment system expects gadget repositories in the `repos/` directory:

```bash
cd repos

# Clone Twinkle (or any other gadget you want to deploy)
git clone https://github.com/wikimedia-gadgets/twinkle.git
```

You could also just create a symlink to your local repository of the gadget.

### 5. Build

```bash
# Build both client and server
npm run build

# Or build individually:
npm run build:client
npm run build:server
```

### 6. Run

#### Development mode

```bash
# Start the server in development mode
cd server
npm run dev

# In another terminal, start the client
cd client
npm run dev
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:3001

The `PORT` environment variable can be used to configure the ports on which client and server run. Backend API calls are also sent to the frontend URL. Vite proxies them to the backend (see configuration in vite.config.ts).

#### Production mode

```bash
# Build the project first
npm run build

# Start the server
npm test
```

In production mode, the application will be available at http://localhost:3000. The client does **not** run separately. Instead, the build artefacts are served statically by the server.

### 7. Run the tests

```bash
npm run test:unit
```

This checks that `gadget-conf.ts` loads and that every gadget entry has the right shape. It also runs in CI on pull requests.

## Deploy gadget-deploy to Toolforge (https://gadget-deploy.toolforge.org/)

To add a repo (only need to do this one time):

```
ssh login.toolforge.org
become gadget-deploy
cd ~/www/js/repos
git clone https://github.com/user-name/repo-name.git
```

To deploy a config change (or any other change to this repo):

```
ssh login.toolforge.org
become gadget-deploy
cd ~/www/js
npm run deploy
```

## Troubleshooting

### Common issues

1. **OAuth authentication fails**
   - Verify your `client_id` and `client_secret` in `server/conf.ts`
   - Ensure the callback URL matches your OAuth consumer registration

2. **Deployment fails**
   - Check that the gadget repository exists in `repos/`
   - Check that gadget repository does not have any uncommitted changes
   - Verify the gadget has the required deployment scripts
   - Check the real-time logs in the web interface

3. **Build errors**
   - Ensure all dependencies are installed
   - Check TypeScript compilation errors
   - Verify Node.js version compatibility

### Logs

Server logs are available in the console where you started the server. The application uses [Winston](https://npmjs.com/package/winston) for structured logging.
