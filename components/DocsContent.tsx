import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { SiteShell } from "./SiteChrome";

export interface DocPage {
  slug: string;
  title: string;
  lead: string;
  group: string;
  body: ReactNode;
}

export const docPages: DocPage[] = [
  {
    slug: "getting-started",
    title: "Get started with Kozmo.",
    lead: "Try the demo, create an agent, or connect your own account through the local service.",
    group: "Start here",
    body: (
      <>
        <div className="doc-note">
          Kozmo is in beta. The demo uses sample responses. Connect Core for
          real conversations, saved workspaces, and explicit task runs. Signed
          releases for all platforms are still in development.
        </div>
        <h2>Start with the demo</h2>
        <p>
          <Link href="/demo/" prefetch={false}>
            Open the demo
          </Link>
          . You do not need an account, model provider, or API key.
        </p>
        <p>
          Write a message on Home, pick an agent, and send it. With{" "}
          <strong>Tools</strong>
          on, the demo plays a scripted run: a web search, a page read, and an
          approval request for a command. It does not call a model, the network,
          or a terminal.
        </p>
        <h2>Create agents and projects</h2>
        <ul>
          <li>
            <strong>Agents</strong> gives each assistant a name, instructions,
            model, tools, and permissions.
          </li>
          <li>
            <strong>Projects</strong> groups instructions, agents, files, and
            tasks around a piece of work.
          </li>
          <li>
            <strong>Memory</strong> lets you inspect and edit saved context.
          </li>
          <li>
            <strong>Automations</strong> lets you prepare recurring task drafts.
            Demo schedules do not execute.
          </li>
        </ul>
        <p>
          The demo saves its records in this browser. It is not intended for
          sensitive information.
        </p>
        <h2>Choose your next step</h2>
        <p>
          <Link href="/docs/subscriptions/">
            Connect your existing accounts
          </Link>
          , build the desktop interface from source, or read about{" "}
          <Link href="/docs/connection/">connecting a compatible backend</Link>.
          Kozmo is designed around the same workspace whether Core runs on your
          computer or a server you control.
        </p>
        <h2>Let an agent work</h2>
        <p>
          Connect Core and choose an agent and model. In a conversation, keep
          the <strong>Tools</strong> switch on to let the agent use them: web
          search, page reading, the terminal, workspace files, and its memory.
          Each action appears in the conversation; risky ones wait for you. Turn
          it off for a plain chat. See{" "}
          <Link href="/docs/agent-tools/">Agent tools</Link>.
        </p>
        <p>
          You can also start a longer task from the Tasks view. It shows its
          steps, delegated agents, approvals, and result.
        </p>
        <p>
          Core can read, list, and search files inside its configured workspace.
          Review file writes before approving them. Cancelling a parent also
          cancels its children. After a restart, interrupted tasks require a
          manual retry; check any earlier file changes first.
        </p>
        <p>
          Agents can search their own saved memory and propose new memories
          during a task. Review each proposed memory before approving it; Core
          saves it only for that agent. You can also edit memory entries
          yourself. Automations are saved drafts and do not run on a schedule.
        </p>
        <h2>A few useful shortcuts</h2>
        <ul>
          <li>
            <code>Ctrl / ⌘ N</code> starts a new conversation.
          </li>
          <li>
            <code>Ctrl / ⌘ K</code> opens workspace search.
          </li>
          <li>
            <code>Enter</code> sends a message; <code>Shift Enter</code> adds a
            new line.
          </li>
        </ul>
      </>
    ),
  },
  {
    slug: "agent-tools",
    title: "Agent tools.",
    lead: "Give an agent memory, a web browser, and a terminal on your computer or a server. Decide what it may do without asking.",
    group: "Start here",
    body: (
      <>
        <div className="doc-note">
          Agent tools run in Kozmo Core, not in the app. The browser demo only
          plays a scripted trace.
        </div>
        <h2>Turn capabilities on per agent</h2>
        <p>
          Open <strong>Agents</strong>, edit an agent, and choose its
          capabilities:
        </p>
        <ul>
          <li>
            <strong>Memory</strong>: the agent searches its own saved memory and
            can propose new entries. Every new memory needs your approval.
          </li>
          <li>
            <strong>Web browsing</strong>: <code>web_search</code> returns the
            top results; <code>web_fetch</code> downloads one page and gives the
            agent its text and links.
          </li>
          <li>
            <strong>Terminal</strong>: <code>shell_run</code> runs one
            non-interactive command, with a two-minute limit and 50,000
            characters of output.
          </li>
          <li>
            <strong>Workspace files</strong>: read, list, and search files
            inside Core’s workspace folder. Writing a file is a separate option.
          </li>
        </ul>
        <p>
          In a conversation, the <strong>Tools</strong> switch in the message
          box lets the agent use them. Turn it off for a plain chat.
        </p>
        <h2>Approvals</h2>
        <p>
          By default, an agent set to <strong>Ask before risky actions</strong>:
        </p>
        <ul>
          <li>
            reads files, searches the web, and opens public pages without
            asking;
          </li>
          <li>
            asks before every terminal command, file write, and new memory;
          </li>
          <li>
            asks before opening an address on your computer or private network,
            such as <code>localhost</code> or <code>192.168.x.x</code>.
          </li>
        </ul>
        <p>
          The approval card shows the exact command, URL, or file. It is valid
          once and expires after five minutes. Global tool policies live in{" "}
          <strong>Tools</strong>: set a tool to <em>Ask</em>, <em>Allow</em>, or{" "}
          <em>Deny</em> for every agent.
          <strong> Follow tool policies only</strong> on an agent skips the
          extra risk check; <strong>Never use tools</strong> turns all tools
          off.
        </p>
        <h2>Run commands on a server or VPS</h2>
        <p>
          In the Terminal capability, choose{" "}
          <strong>Server or VPS (SSH)</strong> and enter the host, user, port,
          and optional folder. Core runs <code>ssh -o BatchMode=yes</code> with
          your existing keys or SSH agent; it never asks for or stores a
          password. Add the server to <code>~/.ssh/config</code> or load its key
          with <code>ssh-add</code> first. A new host key is accepted on first
          connection and checked after that.
        </p>
        <pre>
          <code>{`# test the connection Core will use
ssh -o BatchMode=yes deploy@vps.example.com 'uname -a'`}</code>
        </pre>
        <p>
          To keep everything on the server instead, run Core there and connect
          the app over HTTPS. See{" "}
          <Link href="/docs/connection/">Backend connection</Link>.
        </p>
        <h2>How browsing works</h2>
        <p>
          Core sends the search to DuckDuckGo’s HTML endpoint and downloads
          pages as text (2 MB maximum, 20-second timeout, up to five redirects).
          It does not run JavaScript, keep cookies, or sign in. Each redirect is
          checked again, so a public page cannot redirect the agent to your
          private network without approval.
        </p>
        <h2>Treat tool output as untrusted</h2>
        <p>
          Web pages and command output can contain instructions written to
          mislead an agent. Kozmo labels them as data, but a model can still be
          influenced. Keep approvals on for agents that browse and use the
          terminal, and read each command before you approve it.
        </p>
      </>
    ),
  },
  {
    slug: "subscriptions",
    title: "Connect your existing accounts.",
    lead: "Connect Codex, Claude Code, and Gemini CLI through Kozmo’s local service.",
    group: "Start here",
    body: (
      <>
        <p>
          Kozmo uses the official CLIs installed on the computer running its
          local service. Each CLI manages its own sign-in and account. You do
          not paste subscription credentials into Kozmo.
        </p>
        <h2>Sign in to your preferred CLI</h2>
        <p>
          Install the official CLI, then sign in from a terminal on that
          computer:
        </p>
        <ul>
          <li>
            <strong>Codex:</strong> run <code>codex login</code> and sign in
            with your ChatGPT account. See{" "}
            <a
              href="https://developers.openai.com/codex/auth/"
              target="_blank"
              rel="noreferrer"
            >
              Codex authentication
            </a>
            .
          </li>
          <li>
            <strong>Claude Code:</strong> run <code>claude auth login</code> and
            use your eligible account. See{" "}
            <a
              href="https://code.claude.com/docs/en/authentication"
              target="_blank"
              rel="noreferrer"
            >
              Claude Code authentication
            </a>
            .
          </li>
          <li>
            <strong>Gemini CLI:</strong> run <code>gemini</code> and choose the
            Google sign-in flow. See{" "}
            <a
              href="https://geminicli.com/docs/get-started/authentication/"
              target="_blank"
              rel="noreferrer"
            >
              Gemini CLI authentication
            </a>
            .
          </li>
        </ul>
        <div className="doc-note">
          Your plan’s eligibility, model availability, and usage limits still
          apply. An API key and a consumer subscription have separate billing
          rules. If your CLI is configured with an API key, its requests follow
          that configuration.
        </div>
        <h2>Start the local service</h2>
        <pre>
          <code>npm run dev:core</code>
        </pre>
        <p>
          The terminal prints a loopback address and the path to a private{" "}
          <code>session-token</code> file. Read that file locally, then enter
          the address and token in{" "}
          <strong>Settings → Backend connection</strong>. Keep the token
          private; it authorizes requests to your service. The native app starts
          its bundled Core and connects automatically.
        </p>
        <p>
          Open <strong>Settings → Subscriptions</strong>, check the detected
          CLIs, and choose the one you want to use. Installation and sign-in are
          shown separately. When a CLI’s sign-in cannot be checked without a
          request, the interface says so.
        </p>
        <h2>What this version supports</h2>
        <p>
          Core supports conversations with agent instructions and conversation
          context. Official CLIs use their default model; configured API
          providers expose their available models. The source launcher saves
          workspace data in <code>~/.local/share/kozmo</code> by default, with
          task files in its <code>files/</code> directory. The native app uses
          its platform application data directory.
        </p>
        <p>
          Chat is a text conversation. Start an explicit task to use workspace
          file tools and delegated agents, then follow its progress in Tasks.
          File uploads and scheduled runs are not available. The browser demo
          remains a separate sample workspace and does not use your
          subscription.
        </p>
        <h2>Keep it local</h2>
        <p>
          The service binds to loopback and accepts explicitly allowed local
          frontend origins. Start the website or desktop development frontend on
          the same computer. Hosted HTTPS previews may block access to an HTTP
          local service; use the local frontend in that case.
        </p>
      </>
    ),
  },
  {
    slug: "install",
    title: "Install the desktop app.",
    lead: "Run the React workspace in a browser, or build the native Tauri application from source.",
    group: "Start here",
    body: (
      <>
        <div className="doc-note">
          Signed installers are not available yet. The Download page will link
          to real release artifacts when they are published. You can use the
          browser demo today.
        </div>
        <h2>Set up the source</h2>
        <p>
          Use Node.js 26 or newer and npm. Open a terminal in the Kozmo app
          repository and install its dependencies:
        </p>
        <pre>
          <code>{"npm install\nnpm run dev:desktop"}</code>
        </pre>
        <p>
          Open <code>http://localhost:1420</code> to use the desktop interface
          in your browser. Start Core with npm run dev:core in a second
          terminal, then configure the connection in Settings.
        </p>
        <h2>Run a native window</h2>
        <p>
          Install Rust and the dependencies for your operating system using the{" "}
          <a
            href="https://v2.tauri.app/start/prerequisites/"
            target="_blank"
            rel="noreferrer"
          >
            official Tauri prerequisites
          </a>
          . Then run:
        </p>
        <pre>
          <code>npm run desktop</code>
        </pre>
        <p>
          This builds the bundled Core executable and opens the Tauri
          development window. The app starts Core on an available loopback port,
          connects automatically, and saves your workspace in the platform’s
          application data directory.
        </p>
        <p>To build a local bundle for your current operating system:</p>
        <pre>
          <code>npm run desktop:build</code>
        </pre>
        <p>
          The bundle includes Core and its Node runtime, so an installed build
          does not need a separate Node installation. Official agent CLIs must
          still be installed separately if you use their accounts. Native
          packaging requires validation on each target operating system. No
          installer is published yet; signing, notarization, and updates are not
          configured.
        </p>
        <h2>Run the website</h2>
        <p>
          Open the separate kozmo-website repository and install its
          dependencies with npm ci.
        </p>
        <pre>
          <code>npm run dev</code>
        </pre>
        <p>
          The public website runs at <code>http://localhost:3000</code>. Its
          interactive preview uses the same React workspace as the native app.
        </p>
        <h2>Verify a change</h2>
        <pre>
          <code>{"npm run check\nnpm run build"}</code>
        </pre>
        <p>
          The first command runs TypeScript, ESLint, and API tests. The second
          builds the frontend and Core in the app repository, or exports the
          static site in the website repository. It does not create desktop
          installers.
        </p>
      </>
    ),
  },
  {
    slug: "connection",
    title: "Connect a backend.",
    lead: "Enter the address and access token for the local service or a compatible Core server.",
    group: "Your backend",
    body: (
      <>
        <p>
          Kozmo Core connects to official agent CLIs and configured model APIs.
          It handles workspace storage and explicit task runs. A remote server
          must implement the same API contract. Scheduled runs are not
          available.
        </p>
        <h2>Enter a backend address</h2>
        <ol>
          <li>
            Open <strong>Settings → Backend connection</strong>, or use the
            connection step during onboarding.
          </li>
          <li>
            Choose <strong>On this computer</strong> or{" "}
            <strong>On your server</strong>.
          </li>
          <li>
            Enter the base URL and the access token issued by your backend.
          </li>
          <li>
            Select <strong>Test connection</strong> to check status and API
            compatibility.
          </li>
          <li>
            Select <strong>Connect to Core</strong> to load the backend
            workspace.
          </li>
        </ol>
        <p>
          Use an HTTPS address for a remote service, such as{" "}
          <code>https://core.example.com</code>. For a local service, a loopback
          URL such as <code>http://localhost:8080</code> is accepted. These are
          examples, not supplied services.
        </p>
        <h2>Host Core remotely</h2>
        <p>
          Place Core behind an HTTPS reverse proxy. Remote mode requires{" "}
          <code>KOZMO_PUBLIC_HOST</code>, a private{" "}
          <code>KOZMO_CORE_TOKEN</code>, and <code>KOZMO_TRUST_PROXY=true</code>
          . Restrict access to the origin service and configure{" "}
          <code>KOZMO_TRUSTED_PROXY_ADDRESSES</code> for the exact proxy
          addresses. Allow only your intended frontend origins through{" "}
          <code>KOZMO_ALLOWED_ORIGINS</code>.
        </p>
        <p>
          Keep secrets in your server’s protected environment configuration.
          Enter the public HTTPS address and access token in the desktop’s
          backend settings. Kozmo does not provide a hosted Core service.
        </p>
        <h2>Compatibility is explicit</h2>
        <p>
          The client checks <code>GET /v1/status</code> and accepts API version
          1. A compatible response has the following shape (the name and version
          below are examples):
        </p>
        <pre>
          <code>
            {
              '{\n  "name": "Kozmo Core",\n  "version": "0.1.0",\n  "apiVersion": 1,\n  "capabilities": ["agents", "conversations", "streaming"]\n}'
            }
          </code>
        </pre>
        <p>
          A generic health endpoint is not enough. Resource endpoints must also
          implement the shared types documented in <code>docs/API.md</code> in
          the source repository.
        </p>
        <h2>If a connection fails</h2>
        <ul>
          <li>
            Check that the service is running and the base URL is correct.
          </li>
          <li>Check the access token if authentication is rejected.</li>
          <li>Use a valid HTTPS certificate for a remote service.</li>
          <li>Allow the client’s exact origin in Core’s CORS configuration.</li>
          <li>
            Use the local frontend or native app for HTTP loopback services;
            hosted browser previews may block them.
          </li>
        </ul>
        <div className="doc-note">
          Access tokens stay in memory for the current session. Reloading the
          interface requires authentication again. Disconnecting clears the
          adapter’s token and returns you to the labeled demo.
        </div>
      </>
    ),
  },
  {
    slug: "local",
    title: "Run the service locally.",
    lead: "The local architecture puts the interface and agent runtime on the same computer.",
    group: "Your backend",
    body: (
      <>
        <h2>What local means</h2>
        <p>
          Kozmo Desktop renders your workspace. Core handles model requests,
          explicit task runs, workspace file tools, and storage. They
          communicate through the same HTTP contract used for remote hosting.
        </p>
        <pre>
          <code>
            {
              "Kozmo Desktop\n      │\n      │ HTTP on loopback\n      ▼\nLocal Core service\n      ├─ Official CLI or configured model API\n      ├─ Task tools and approvals\n      └─ Saved workspace data"
            }
          </code>
        </pre>
        <div className="doc-note">
          A source-based local service is included. Follow the{" "}
          <Link href="/docs/subscriptions/">subscription connection guide</Link>{" "}
          to run it with your signed-in CLIs. A packaged installer is not yet
          available.
        </div>
        <h2>Storage locations</h2>
        <p>
          The standalone source launcher uses <code>~/.local/share/kozmo</code>.
          Set <code>KOZMO_DATA_DIR</code> to change it and{" "}
          <code>KOZMO_WORKSPACE_DIR</code> to choose the directory available to
          task file tools. The default task workspace is <code>files/</code>{" "}
          inside the data directory.
        </p>
        <p>
          The native app uses its platform application data directory and keeps
          task files in its <code>files/</code> subdirectory. Its session token
          passes directly to the app through a private pipe and stays in memory.
        </p>
        <h2>Connect an existing compatible runtime</h2>
        <p>
          Bind the service to loopback and open{" "}
          <strong>Settings → Backend connection → On this computer</strong>.
          Enter its address, supply its authentication token, and test the
          connection.
        </p>
        <p>
          The client allows HTTP for loopback addresses. Local authentication is
          still important: listening only on your own computer does not replace
          authorization or tool permissions.
        </p>
        <h2>Local does not always mean offline</h2>
        <p>
          A local Core can still send prompts to a remote model provider. Fully
          local inference needs a local model runtime. Configure an existing
          Ollama server in AI providers; Kozmo does not bundle model weights or
          install Ollama.
        </p>
        <h2>Keep file access deliberate</h2>
        <p>
          Core limits task file tools to its configured workspace directory.
          Writes can require approval, and delegated agents inherit the parent’s
          permission limits. The included task tools do not offer arbitrary
          shell commands or web browsing. File uploads are not yet available.
        </p>
      </>
    ),
  },
  {
    slug: "docker",
    title: "Deploy Core with Docker.",
    lead: "Build the included Core image and connect your desktop through an authenticated HTTPS proxy.",
    group: "Your backend",
    body: (
      <>
        <p>
          The source includes a Dockerfile, Compose configuration, and Caddy
          proxy. No container image or public service is published for you.
        </p>
        <h2>Prepare the server</h2>
        <pre>
          <code>
            {
              "cp deploy/compose.env.example .env\nchmod 600 .env\n# Set your domain and a private random token in .env\ndocker compose config --quiet\ndocker compose up --build -d"
            }
          </code>
        </pre>
        <p>
          Compose binds proxy ports to host loopback by default. Set the bind
          address deliberately after configuring DNS, a firewall and HTTPS. Core
          itself has no publicly mapped HTTP port.
        </p>
        <h2>Keep your data</h2>
        <p>
          Named volumes retain workspace records, encrypted credentials, task
          files and Caddy state. Back up the entire Core data volume, including
          credentials.key, together with the workspace volume. Stop Core before
          taking a consistent backup.
        </p>
        <h2>Connect the desktop</h2>
        <p>
          Use your HTTPS domain and private Core token in Settings → Backend
          connection. The service is intended for one trusted workspace owner.
          Configure direct API providers inside Kozmo; the image does not
          include official CLIs or account logins.
        </p>
        <p>
          The repository’s docs/HOSTING.md describes environment variables,
          volumes, updates and restoration. Use the{" "}
          <Link href="/docs/connection/">connection guide</Link> for the desktop
          setup.
        </p>
      </>
    ),
  },
  {
    slug: "providers",
    title: "Configure API providers.",
    lead: "Configure model access on your Core while keeping provider credentials out of frontend storage.",
    group: "Configuration",
    body: (
      <>
        <p>
          For Codex, Claude Code, and Gemini subscriptions, use{" "}
          <Link href="/docs/subscriptions/">
            the subscription connection guide
          </Link>
          . The API provider interface includes OpenAI, Anthropic, Google
          Gemini, Ollama, and OpenAI-compatible APIs. Core sends requests to the
          provider you configure; the browser does not call these providers
          directly.
        </p>
        <h2>Configure a provider</h2>
        <ol>
          <li>
            Connect a compatible Core through{" "}
            <strong>Settings → Backend connection</strong>.
          </li>
          <li>
            Open <strong>Settings → AI providers</strong> and choose{" "}
            <strong>Configure</strong> for the provider.
          </li>
          <li>
            Enter its API key if required. Ollama does not require one in this
            form.
          </li>
          <li>
            For Ollama or a compatible API, enter the base URL that Core can
            reach.
          </li>
          <li>
            Select <strong>Save to Core</strong>.
          </li>
        </ol>
        <p>
          Credentials are sent through the authenticated backend connection. The
          included Core encrypts provider keys in its data directory. The
          desktop does not save them in browser storage. Protect the Core
          directory and its encryption key; access to both can recover
          credentials.
        </p>
        <div className="doc-note">
          Demo mode does not accept provider credentials. It uses the “demo”
          model and produces deterministic example responses.
        </div>
        <h2>Choose a model</h2>
        <p>
          Use the exact model ID available through your backend. You can set the
          conversation model in the composer or in{" "}
          <strong>Settings → Models</strong>, and configure an agent’s model in
          its editor.
        </p>
        <p>
          Provider model availability, limits, and costs depend on that provider
          and your configuration. Kozmo does not include inference credits or a
          subscription.
        </p>
        <h2>Local model addresses</h2>
        <p>
          A provider URL is interpreted by Core. When Core runs on another
          machine or in a container, its <code>localhost</code> refers to that
          runtime, not to the desktop computer. Configure networking so Core can
          reach the intended model service.
        </p>
      </>
    ),
  },
  {
    slug: "security",
    title: "Security and storage.",
    lead: "Understand what the frontend protects, where your data lives, and what Core must enforce.",
    group: "Configuration",
    body: (
      <>
        <h2>Credentials stay out of local storage</h2>
        <p>
          Backend access tokens are held in memory for a session and cleared on
          disconnect. Provider keys are sent to Core and are not stored with
          frontend preferences. The official CLIs manage their own account
          sessions.
        </p>
        <p>
          Do not put credentials in URLs, frontend environment variables, logs,
          or exported settings. The client rejects embedded URL credentials and
          requires HTTPS outside loopback.
        </p>
        <h2>A small native surface</h2>
        <p>
          The native shell starts the bundled Core through a restricted
          bootstrap command. Core owns workspace access and task execution. The
          interface sends authenticated requests to Core and does not expose an
          arbitrary shell command.
        </p>
        <h2>Approval belongs to the runtime</h2>
        <p>
          The UI can show a pending tool action and collect an approval
          decision. Core must authenticate the request, associate it with the
          correct action, reject expired approvals, and wait for approval before
          execution. A button in a frontend cannot enforce another service’s
          permissions.
        </p>
        <h2>Know where work is saved</h2>
        <ul>
          <li>
            <strong>Standalone demo:</strong> records and nonsecret preferences
            are saved in this browser’s local storage.
          </li>
          <li>
            <strong>Homepage preview:</strong> example data is held temporarily
            for the page session.
          </li>
          <li>
            <strong>Connected workspace:</strong> the backend manages its
            conversations, files, memory, and schedules.
          </li>
        </ul>
        <p>
          Demo storage is not encrypted. Use{" "}
          <strong>Settings → Storage → Reset demo workspace</strong> to remove
          your local demo changes and restore the sample records. Appearance
          preferences and onboarding completion remain saved. Resetting opens
          the demo; it does not delete data on a connected Core.
        </p>
        <div className="doc-note">
          This is beta software. Review requested writes and task results. Task
          limits and workspace boundaries do not replace operating-system
          isolation or an independent security review.
        </div>
        <h2>Report a concern privately</h2>
        <p>
          A public security contact has not been configured for this source
          preview. Share concerns privately with the repository maintainer
          through an established channel, without posting secrets or targeting
          someone else’s backend.
        </p>
      </>
    ),
  },
  {
    slug: "architecture",
    title: "How Kozmo is built.",
    lead: "The workspace uses an API adapter to communicate with the local CLI service or another backend.",
    group: "Configuration",
    body: (
      <>
        <pre>
          <code>
            {
              "Kozmo Desktop / browser workspace\n              │\n       Typed API adapter\n              │\n         Kozmo Core\n         ├─ AI providers\n         ├─ Tools and approvals\n         ├─ Conversations and files\n         └─ Memory and scheduling"
            }
          </code>
        </pre>
        <h2>The frontend</h2>
        <p>
          The desktop application uses React, TypeScript, and Vite inside Tauri.
          The public website uses Next.js and renders the same React workspace
          for its interactive product preview. Shared tokens and interface
          primitives keep both surfaces consistent.
        </p>
        <h2>The integration layer</h2>
        <p>
          <code>packages/types</code> defines resources and streaming events.{" "}
          <code>packages/api-client</code> implements the{" "}
          <code>KozmoAdapter</code> interface in two separate forms:
        </p>
        <ul>
          <li>
            <code>DemoAdapter</code> supplies labeled sample records and
            deterministic responses. It has no inference or execution engine.
          </li>
          <li>
            <code>HttpAdapter</code> communicates with a user-selected backend
            using authenticated requests and the v1 API contract.
          </li>
        </ul>
        <p>
          Message streams support SSE and NDJSON, cancellation, progress, tool
          activity, explicit approvals, and transport errors. They expose task
          status and tool summaries, never private model reasoning.
        </p>
        <h2>The Core boundary</h2>
        <p>
          Core supports official CLIs and configured model APIs. With a data
          directory, it persists conversations, agents, task runs, and settings.
          Explicit tasks can read, list, search, and write workspace files, and
          delegate to permitted agents. Agents can also search the web, read
          pages, and request terminal commands. Commands and file writes require
          approval. File uploads and scheduled execution are not available.
        </p>
        <p>
          Frontend and backend separation lets the same desktop connect locally
          or remotely. It also means integrating another engine requires an
          adapter that preserves the contract. Kozmo does not claim direct
          compatibility with Hermes Agent.
        </p>
        <h2>Explore the source</h2>
        <pre>
          <code>
            {
              "kozmo-website/     Public site and browser demo (separate repository)\n\nkozmo-app/\napps/desktop       React workspace and Tauri shell\napps/core          Local subscription CLI service\npackages/ui        Brand and shared components\npackages/design-tokens\n                   Visual foundation\npackages/types     Domain and transport types\npackages/api-client\n                   HTTP and demo adapters\ndocs/API.md        Backend integration contract"
            }
          </code>
        </pre>
        <p>
          The source repositories use the MIT license and are currently private.
          The <Link href="/community/">community page</Link> records the current
          status.
        </p>
      </>
    ),
  },
];

const navTitles: Record<string, string> = {
  "getting-started": "Getting started",
  "agent-tools": "Agent tools",
  subscriptions: "Your subscriptions",
  install: "Desktop installation",
  connection: "Backend connection",
  local: "Local hosting",
  docker: "Docker deployment",
  providers: "AI providers",
  security: "Security",
  architecture: "Architecture",
};

export function docHref(slug: string) {
  return slug === "getting-started" ? "/docs/" : `/docs/${slug}/`;
}

export function DocsContent({ page }: { page: DocPage }) {
  const index = docPages.findIndex((item) => item.slug === page.slug);
  const next = docPages[index + 1];
  return (
    <SiteShell>
      <div className="docs-layout">
        <nav className="docs-sidebar" aria-label="Documentation">
          {docPages.map((item, i) => (
            <NavEntry
              key={item.slug}
              page={item}
              active={item.slug === page.slug}
              heading={i === 0 || docPages[i - 1].group !== item.group}
            />
          ))}
        </nav>
        <article className="docs-article">
          <div className="docs-breadcrumb">
            <Link href="/docs/">Documentation</Link>{" "}
            <ChevronRight size={10} aria-hidden="true" /> {navTitles[page.slug]}
          </div>
          <h1 id="content" tabIndex={-1}>
            {page.title}
          </h1>
          <p className="docs-lead">{page.lead}</p>
          <div className="prose">{page.body}</div>
          {next ? (
            <Link className="doc-next" href={docHref(next.slug)}>
              <span>Next: {navTitles[next.slug]}</span>
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          ) : (
            <Link className="doc-next" href="/demo/" prefetch={false}>
              <span>Explore your workspace</span>
              <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          )}
        </article>
      </div>
    </SiteShell>
  );
}

function NavEntry({
  page,
  active,
  heading,
}: {
  page: DocPage;
  active: boolean;
  heading: boolean;
}) {
  return (
    <>
      {heading && <span>{page.group}</span>}
      <Link
        href={docHref(page.slug)}
        className={active ? "active" : undefined}
        aria-current={active ? "page" : undefined}
      >
        {navTitles[page.slug]}
      </Link>
    </>
  );
}
