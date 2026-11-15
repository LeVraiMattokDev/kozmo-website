import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { DocsNavigation } from "./DocsNavigation";
import { CodeBlock } from "./CodeBlock";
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
    lead: "Explore the demo, meet your bots and learn what you need to run the desktop app.",
    group: "Start here",
    body: (
      <>
        <div className="doc-note">
          Kozmo is in beta. There is no published installer, and source access
          is currently private. The browser demo is open to everyone.
        </div>
        <h2>Try the workspace first</h2>
        <p>
          <Link href="/demo/" prefetch={false}>
            Open the browser demo
          </Link>
          . You do not need an account or API key. Write a message, pick a bot
          and send it. With Tools on, web-enabled bots can play a scripted
          search and page read. Choose Atlas and ask it to run a command to try
          approval. The demo does not call a model or execute tools.
        </p>
        <p>
          The demo saves its records in this browser when local storage is
          available. Use sample content. It does not include the desktop’s live
          browser or character editor yet.
        </p>
        <h2>Meet your team</h2>
        <p>
          Kozmo is the default bot in the desktop app. It acts as chief of
          staff: it can delegate to Atlas for code and servers, Ada for
          research, and Muse for writing. It follows their tasks and combines
          their results. You can talk to the specialists directly too.
        </p>
        <p>
          Under <strong>Your bots</strong>, edit a bot’s instructions, model,
          tools and character. Projects group conversations with their own
          instructions and assigned bots. Memory lets you inspect and edit each
          bot’s saved notes.
        </p>
        <h2>Run the desktop app</h2>
        <p>
          If you have source access, follow the{" "}
          <Link href="/docs/install/">build guide</Link>. The native app starts
          Core automatically. Core is the service that stores the workspace and
          runs models and tools. You can run it on your computer or{" "}
          <Link href="/docs/connection/">host it on a server</Link>.
        </p>
        <p>
          Connect an installed Codex, Claude Code or Gemini CLI through its
          existing sign-in, or configure an API provider. Provider eligibility,
          model availability and usage limits still apply.
        </p>
        <h2>Give a bot work</h2>
        <p>
          In a connected conversation, choose a bot and model and keep{" "}
          <strong>Tools</strong> on. The bot can use its enabled browser,
          terminal, file and memory tools. Turn Tools off for plain chat. You
          can also start an explicit task from Tasks.
        </p>
        <p>
          Commands, file writes and live-browser tool actions ask first by
          default. New memories always need approval. Review the payload in the
          conversation before approving. Cancelling a parent task also cancels
          its children.
        </p>
        <h2>Know what is missing</h2>
        <p>
          Automations are saved schedule drafts and do not execute. Workspace
          file uploads and external service integrations are not implemented.
          Linux is the tested development platform; macOS and Windows need live
          validation.
        </p>
        <h2>Useful shortcuts</h2>
        <ul>
          <li>
            <code>Ctrl / ⌘ N</code> starts a new conversation.
          </li>
          <li>
            <code>Ctrl / ⌘ K</code> opens workspace search.
          </li>
          <li>
            On desktop, Enter sends; Shift Enter adds a line. On touch devices,
            use the Send button.
          </li>
        </ul>
      </>
    ),
  },
  {
    slug: "bots",
    title: "Meet and edit your bots.",
    lead: "Start with a chief of staff and three specialists. Make their instructions, tools and characters your own.",
    group: "Start here",
    body: (
      <>
        <h2>Kozmo is your chief of staff</h2>
        <p>
          Kozmo is the default bot for new conversations. It is instructed to
          own the request, delegate bounded work to eligible specialists and
          deliver a combined response. It can start up to three independent
          delegated tasks in one request, subject to the configured limits.
        </p>
        <ul>
          <li>
            <strong>Atlas:</strong> code and server work.
          </li>
          <li>
            <strong>Ada:</strong> research and source comparisons.
          </li>
          <li>
            <strong>Muse:</strong> writing and editing.
          </li>
        </ul>
        <p>
          Delegated work appears in the conversation and Tasks. A child can use
          only tools allowed by both its own policy and its ancestors. A parent
          waits for its children; cancelling it cancels them. Model instructions
          guide the work, but do not guarantee that a particular task succeeds.
        </p>
        <h2>Change a bot’s brief</h2>
        <p>
          Open <strong>Your bots</strong> and edit a bot. Choose its name,
          description, instructions and model. Select its memory, web, terminal
          and workspace capabilities. File writing is separate from reading.
          Review its delegation and approval settings before giving it access.
        </p>
        <h2>Make its character recognisable</h2>
        <p>
          The Character editor offers a shape, colour, expression and accessory.
          Upload a PNG, JPEG or WebP under 5 MB if you prefer an image. It is
          centre-cropped and resized to 256 × 256 pixels on the device before
          being stored with the bot.
        </p>
        <p>
          Choose <strong>Use character instead</strong> to return from an
          uploaded image to the character. Image generation is not included.
        </p>
        <div className="doc-note">
          The public demo has an earlier copy of the workspace. The live browser
          and character editor are desktop features and are not present in that
          demo yet.
        </div>
      </>
    ),
  },
  {
    slug: "agent-tools",
    title: "Tools and approvals.",
    lead: "Choose what each bot can use, where commands run and which actions must wait for you.",
    group: "Start here",
    body: (
      <>
        <h2>Enable tools for the job</h2>
        <p>
          Open <strong>Your bots</strong> and edit a bot. Enable the
          capabilities it needs. In a conversation, keep the{" "}
          <strong>Tools</strong> switch on to run the tool loop. Turn it off for
          plain chat. Tools execute in Core, with Core’s operating-system
          permissions.
        </p>
        <ul>
          <li>
            <strong>Memory:</strong> search its own notes and propose new
            entries.
          </li>
          <li>
            <strong>Web:</strong> search, read page text or use a live Chromium
            session. See <Link href="/docs/browser/">Live browser</Link>.
          </li>
          <li>
            <strong>Terminal:</strong> run one non-interactive command on the
            Core computer or an SSH server. Each command has a two-minute limit
            and bounded output.
          </li>
          <li>
            <strong>Workspace files:</strong> list, read and search files inside
            Core’s configured workspace. Enable file writing separately.
          </li>
        </ul>
        <h2>What asks first?</h2>
        <p>
          With <strong>Ask before risky actions</strong>, terminal commands,
          file writes and live-browser tool actions wait for approval. A private
          address requested through the text page reader asks too. A new memory
          always requires approval, even when other tool policies allow actions.
        </p>
        <p>
          The request shows the exact command, file, URL or browser action. You
          can approve it once or decline. It expires after five minutes. Core
          binds the approval to that action; it cannot be reused.
        </p>
        <p>
          Public search, text page reads and file reads normally run without
          asking. In <strong>Tools and permissions</strong>, a global tool
          policy can ask, allow or deny. A bot can add restrictions.{" "}
          <strong>Follow tool policies only</strong> removes its extra risk
          check; <strong>Never use tools</strong> disables its tools.
        </p>
        <div className="doc-note">
          The live browser blocks private destinations and downloads. Approval
          does not unlock those destinations. Only the separate text page reader
          supports approved private-address requests.
        </div>
        <h2>Run commands over SSH</h2>
        <p>
          Choose <strong>Server or VPS (SSH)</strong> in the bot’s Terminal
          capability. Enter its host, user, port and optional working folder.
          Core uses <code>ssh -o BatchMode=yes</code> with existing keys or the
          SSH agent on the Core machine. It never asks for or stores a password.
        </p>
        <p>
          Configure and test your keys first. A new host key is accepted on
          first connection and checked afterwards. When Core runs remotely,
          “this computer” means the Core server, not your desktop.
        </p>
        <h2>Understand the boundary</h2>
        <p>
          Workspace file tools reject paths outside their configured folder and
          symlink components. Shell commands have no equivalent workspace
          sandbox. An approved command can do anything Core’s operating-system
          user can do, locally or on the SSH server.
        </p>
        <p>
          Pages and tool output are untrusted data. A model can still be
          influenced by instructions in them. Read commands before approving
          them, and check results. Task budgets limit execution; they are not
          exact token or spending caps.
        </p>
      </>
    ),
  },
  {
    slug: "browser",
    title: "Use the live browser.",
    lead: "Watch a bot navigate a real website, take control when you need to and hand it back.",
    group: "Start here",
    body: (
      <>
        <h2>Install Chromium beside Core</h2>
        <p>
          Install Chromium on the machine running Core. Core looks for{" "}
          <code>chromium</code> on its PATH. Set <code>KOZMO_CHROMIUM</code> to
          the executable path if needed. Chromium’s sandbox remains enabled.
          Remote Core opens browsers on the server.
        </p>
        <h2>Watch and take control</h2>
        <ol>
          <li>
            Open <strong>Browser</strong> in the desktop workspace and choose a
            bot.
          </li>
          <li>
            The panel shows its live page. Each bot has a separate temporary
            Chromium profile.
          </li>
          <li>
            Select <strong>Take control</strong> before clicking the page,
            navigating or typing into a focused field. The bot waits while you
            control it.
          </li>
          <li>
            Select <strong>Resume bot</strong> to return control.
          </li>
          <li>
            Select <strong>Stop browser</strong> to end the session and clear
            its sign-ins.
          </li>
        </ol>
        <p>
          Closing the panel leaves the browser running until it is stopped or
          Core shuts down. Up to four bot browsers can be open at once. Sessions
          are not restored after a Core restart.
        </p>
        <h2>What bots can do</h2>
        <p>
          The browser can navigate, click, type, send supported keys, scroll and
          read visible page text and controls. Websites can run JavaScript and
          keep cookies during the session. Bot browser actions follow tool
          permissions and ask first under the default risk policy.
        </p>
        <p>
          Private network destinations and downloads are blocked. Do not expect
          a browser session to keep your sign-ins after you stop it.
        </p>
        <h2>Search and text reading still exist</h2>
        <p>
          <code>web_search</code> uses DuckDuckGo’s HTML search.{" "}
          <code>web_fetch</code> returns one page’s text and links, without
          JavaScript or a cookie session. It limits responses to 2 MB, uses a
          20-second timeout and rechecks redirects.
        </p>
        <p>
          The text reader can request a private address with approval under the
          default policy. That is separate from the live browser’s stricter
          destination rules.
        </p>
        <div className="doc-note">
          The website demo plays scripted tool activity. It does not launch
          Chromium, contact searched pages or sign you in to websites.
        </div>
      </>
    ),
  },
  {
    slug: "subscriptions",
    title: "Connect your AI accounts.",
    lead: "Use an installed Codex, Claude Code or Gemini CLI through the sign-in you already have.",
    group: "Start here",
    body: (
      <>
        <h2>Sign in on the Core machine</h2>
        <p>
          Install and sign in to the official CLI on the computer that runs
          Core. The CLI owns its sign-in; do not paste subscription credentials
          into Kozmo.
        </p>
        <ul>
          <li>
            <a href="https://developers.openai.com/codex/auth/">
              Codex authentication
            </a>
          </li>
          <li>
            <a href="https://code.claude.com/docs/en/authentication">
              Claude Code authentication
            </a>
          </li>
          <li>
            <a href="https://geminicli.com/docs/get-started/authentication/">
              Gemini CLI authentication
            </a>
          </li>
        </ul>
        <p>
          Open <strong>Settings → Subscriptions</strong>. Check the detected
          CLIs and choose the one to use. Installation and sign-in checks are
          shown separately. A sign-in that cannot be checked without a request
          is reported as unverified.
        </p>
        <div className="doc-note">
          Your plan’s eligibility, model access and usage limits still apply.
          CLI requests follow that CLI’s configuration. An API key and a
          consumer subscription have separate billing rules.
        </div>
        <h2>Connect Core</h2>
        <p>
          The native app starts and connects to Core automatically. For a source
          frontend in a browser, start Core in a separate terminal:
        </p>
        <CodeBlock>
          <code>npm run dev:core</code>
        </CodeBlock>
        <p>
          The terminal prints its loopback address and the path to a private{" "}
          <code>session-token</code> file. Read the token locally and enter it
          under <strong>Settings → Backend connection</strong>. Keep it private.
        </p>
        <h2>Chat or use tools</h2>
        <p>
          Choose a bot and a connected model. With Tools on, the conversation
          runs Core’s task loop, including enabled tools and delegation. Tools
          off is a plain text chat. The official CLIs use their configured
          default models.
        </p>
        <p>
          Use the native app or local development frontend for HTTP loopback
          Core. A hosted HTTPS page may be blocked from contacting a local HTTP
          service. The scripted website demo does not use your subscription.
        </p>
      </>
    ),
  },
  {
    slug: "install",
    title: "Build the desktop app.",
    lead: "For people with source access: requirements, development commands and the current platform status.",
    group: "Start here",
    body: (
      <>
        <div className="doc-note">
          No installer is published. The repositories are currently private.
          These commands assume you already have a copy of the application
          source. Everyone can{" "}
          <Link href="/demo/" prefetch={false}>
            try the browser demo
          </Link>
          .
        </div>
        <h2 id="native">Open a native window</h2>
        <p>
          Install Node.js 26 or newer, npm, Rust and the{" "}
          <a href="https://v2.tauri.app/start/prerequisites/">
            Tauri prerequisites
          </a>{" "}
          for your operating system. From the application repository:
        </p>
        <CodeBlock>
          <code>{"npm ci\nnpm run desktop"}</code>
        </CodeBlock>
        <p>
          This builds the Core sidecar and opens the native window. The app
          starts Core on an available loopback port, connects automatically and
          saves the workspace in the platform’s application data directory.
        </p>
        <h2>Run the development frontend</h2>
        <p>After installing dependencies, run these in separate terminals:</p>
        <CodeBlock>
          <code>{"npm run dev:core\nnpm run dev:desktop"}</code>
        </CodeBlock>
        <p>
          Open <code>http://127.0.0.1:1420</code>. Enter Core’s address and
          session token in Settings → Backend connection.
        </p>
        <h2>Build a native bundle</h2>
        <CodeBlock>
          <code>npm run desktop:build</code>
        </CodeBlock>
        <p>
          The bundle includes Core and its Node runtime. An installed build does
          not need a separate Node installation. The official CLIs and Chromium
          remain separate installations.
        </p>
        <h2 id="platforms">Platform status</h2>
        <p>
          Linux is the tested development platform. macOS and Windows still need
          live validation. No installer is published, and signing, notarisation
          and automatic updates are not configured. Do not infer release support
          from Tauri’s platform list.
        </p>
        <h2>Check your changes</h2>
        <CodeBlock>
          <code>{"npm run check\nnpm run build"}</code>
        </CodeBlock>
        <p>
          In the app repository, these run TypeScript, ESLint and tests, then
          compile the frontend and Core. They do not create a native installer.
          Use <code>desktop:build</code> for a bundle.
        </p>
        <h2>The website is separate</h2>
        <p>
          From the website source, use <code>npm ci</code> and{" "}
          <code>npm run dev</code> for port 3000. Its <code>npm run build</code>{" "}
          exports static files into <code>out/</code>. Hosting those files does
          not deploy Core.
        </p>
      </>
    ),
  },
  {
    slug: "connection",
    title: "Connect to Core.",
    lead: "Use the local service or connect your desktop to a Core you host over HTTPS.",
    group: "Your Core",
    body: (
      <>
        <h2>Choose the machine that does the work</h2>
        <p>
          Core runs models and tools and stores workspace records. The native
          app starts a bundled local Core automatically. A remote Core does that
          work on the server, including local terminal commands and Chromium
          sessions. Kozmo does not provide a hosted Core service.
        </p>
        <ol>
          <li>
            Open <strong>Settings → Backend connection</strong>.
          </li>
          <li>
            Choose <strong>On this computer</strong> or{" "}
            <strong>On your server</strong>.
          </li>
          <li>Enter the base URL and private access token.</li>
          <li>
            Select <strong>Test connection</strong> to check the API, then{" "}
            <strong>Connect to Core</strong>.
          </li>
        </ol>
        <p>
          Remote addresses require HTTPS. HTTP is accepted for loopback, such as{" "}
          <code>http://127.0.0.1:8080</code>. Embedded URL credentials are
          rejected. Tokens stay in frontend memory for the session and are
          cleared on disconnect.
        </p>
        <h2>Remote configuration</h2>
        <p>
          Put Core behind an HTTPS reverse proxy. Configure{" "}
          <code>KOZMO_PUBLIC_HOST</code>, a private{" "}
          <code>KOZMO_CORE_TOKEN</code> and <code>KOZMO_TRUST_PROXY=true</code>.
          Restrict direct access to Core’s port. Set{" "}
          <code>KOZMO_TRUSTED_PROXY_ADDRESSES</code> for the exact proxy peers
          and <code>KOZMO_ALLOWED_ORIGINS</code> for intended frontends.
        </p>
        <p>
          The service is for one trusted owner, without multi-user accounts or
          tenant isolation. A bearer token authorises access to the workspace.
          Protect it as a secret.
        </p>
        <h2>Compatibility</h2>
        <p>
          The client checks <code>GET /v1/status</code> for API version 1. A
          health endpoint alone is insufficient: a compatible backend must
          implement the shared resource and stream types. The application’s{" "}
          <code>docs/API.md</code> is the contract.
        </p>
        <h2>Troubleshooting</h2>
        <ul>
          <li>Check the address, access token and that Core is running.</li>
          <li>Use a valid HTTPS certificate remotely.</li>
          <li>Allow the frontend’s exact origin in the Core configuration.</li>
          <li>
            Use the native app or local frontend if a hosted page blocks HTTP
            loopback.
          </li>
        </ul>
        <p>
          See <Link href="/docs/docker/">Docker deployment</Link> for the
          included server setup.
        </p>
      </>
    ),
  },
  {
    slug: "local",
    title: "Keep Core on your computer.",
    lead: "Understand local storage, workspace files and which requests can still leave your machine.",
    group: "Your Core",
    body: (
      <>
        <h2>Local app, local runtime</h2>
        <p>
          The native desktop starts Core on loopback. Core handles providers,
          tasks, approvals, browser sessions and storage. The desktop sends
          authenticated requests to it. A standalone source Core is started with{" "}
          <code>npm run dev:core</code>.
        </p>
        <h2>Storage locations</h2>
        <p>
          The native app uses its platform application data directory, with task
          files under <code>files/</code>. The source launcher defaults to{" "}
          <code>~/.local/share/kozmo</code>. Set <code>KOZMO_DATA_DIR</code> to
          change it and <code>KOZMO_WORKSPACE_DIR</code> to choose the file-tool
          workspace.
        </p>
        <p>
          The source launcher writes a private <code>session-token</code> file.
          Native startup passes its token through a private pipe. Frontend
          access tokens stay in memory.
        </p>
        <h2>Local does not mean offline</h2>
        <p>
          Core can send conversation context to a remote provider. Web search
          and browsing contact websites. Local model inference requires a
          separately installed runtime such as Ollama. Kozmo does not bundle
          model weights.
        </p>
        <h2>Keep file access deliberate</h2>
        <p>
          File tools stay within the configured workspace and reject path
          traversal and symlink components. These boundaries are not a sandbox
          for shell commands, which run with Core’s operating-system
          permissions.
        </p>
        <p>
          Keep untrusted concurrent writers out of the same workspace. File
          checks cannot prevent every race with another local process. Workspace
          file uploads are not available.
        </p>
        <h2>Back up the complete workspace</h2>
        <p>
          Stop Core before copying data. Keep the data directory, including{" "}
          <code>workspace.json</code> and <code>credentials.key</code>, together
          with the configured file workspace. Conversations and output are
          plaintext; protect backups.
        </p>
        <p>
          After a restart, active tasks become interrupted and pending approvals
          expire. Nothing resumes automatically. Inspect existing effects before
          retrying the parent task.
        </p>
      </>
    ),
  },
  {
    slug: "docker",
    title: "Deploy Core with Docker.",
    lead: "Build the included image and connect through an authenticated HTTPS proxy.",
    group: "Your Core",
    body: (
      <>
        <p>
          The application source includes a Dockerfile, Compose configuration
          and Caddy proxy. No published container image or hosted service is
          supplied. Source access is required.
        </p>
        <h2>Prepare the deployment</h2>
        <CodeBlock>
          <code>
            {
              "cp deploy/compose.env.example .env\nchmod 600 .env\n# Edit .env with your domain and a private random token\ndocker compose config --quiet\ndocker compose up --build -d"
            }
          </code>
        </CodeBlock>
        <p>
          Use a random token of at least 32 characters. Keep{" "}
          <code>KOZMO_BIND_ADDRESS=127.0.0.1</code> while preparing the
          deployment. Compose binds the proxy to host loopback by default; Core
          has no publicly mapped HTTP port.
        </p>
        <p>
          Public HTTPS needs DNS, a certificate, a firewall and an intentional
          bind-address change. Restrict Core’s origin port and configure trusted
          proxy peers and frontend origins. The application’s{" "}
          <code>docs/HOSTING.md</code> lists the complete settings.
        </p>
        <h2>Models and browsers</h2>
        <p>
          The image does not include the official provider CLIs or their
          sign-ins. Configure direct API providers or prepare a CLI installation
          separately. The live browser requires Chromium on the Core machine; do
          not assume it is included in this image.
        </p>
        <p>
          Provider endpoints allow public HTTPS and explicit loopback. Private
          remote addresses are rejected, including private LAN and container
          addresses. Another container’s model endpoint is not automatically
          supported.
        </p>
        <h2>Keep the data</h2>
        <p>
          Named volumes retain Core records, encrypted provider keys, workspace
          files and Caddy state. Stop Core before backup. Preserve the whole
          data volume, including <code>credentials.key</code>, and the separate
          file-workspace volume. Do not use <code>docker compose down -v</code>{" "}
          if you need to retain them.
        </p>
        <h2>Connect your desktop</h2>
        <p>
          Enter the public HTTPS URL and private token under Settings → Backend
          connection. See <Link href="/docs/connection/">Connect to Core</Link>.
          This is a single-owner service, without tenant isolation.
        </p>
      </>
    ),
  },
  {
    slug: "providers",
    title: "Configure model APIs.",
    lead: "Use an API key or a local model runtime. Core makes provider requests and stores the credentials.",
    group: "Configuration",
    body: (
      <>
        <p>
          Core supports OpenAI, Anthropic, Google, Ollama and OpenAI-compatible
          APIs. For subscription accounts, follow{" "}
          <Link href="/docs/subscriptions/">Connect your AI accounts</Link>.
        </p>
        <h2>Configure a provider</h2>
        <ol>
          <li>Connect to your Core.</li>
          <li>
            Open <strong>Settings → AI providers</strong> and select{" "}
            <strong>Configure</strong>.
          </li>
          <li>
            Enter the API key if needed. Ollama does not require one in the
            form.
          </li>
          <li>
            For Ollama or a compatible API, enter a base URL Core can reach.
          </li>
          <li>
            Select <strong>Save to Core</strong>.
          </li>
        </ol>
        <p>
          Keys go through the authenticated connection to Core. They are
          encrypted in Core’s data directory and are not saved with browser
          preferences. Protect both the stored data and{" "}
          <code>credentials.key</code>.
        </p>
        <h2>Choose a model</h2>
        <p>
          Use a model ID your configured provider supports. Choose the
          conversation model in the composer or Settings → Models. Set a bot’s
          model in its editor. Official CLIs use their configured defaults.
        </p>
        <p>
          Kozmo includes no inference credits or provider subscription.
          Availability, costs and usage limits depend on your provider and
          configuration. The website demo does not accept provider credentials.
        </p>
        <h2>Check the endpoint</h2>
        <p>
          A provider URL is interpreted on the Core machine. For remote or
          container Core, <code>localhost</code> means that runtime. Public
          HTTPS and explicit loopback endpoints are supported. Private remote
          endpoints are rejected, including during DNS resolution, and redirects
          are not followed.
        </p>
        <p>
          Install Ollama and model weights separately if you want local
          inference.
        </p>
      </>
    ),
  },
  {
    slug: "security",
    title: "Security and storage.",
    lead: "What approvals protect, what they do not and how to look after a connected workspace.",
    group: "Configuration",
    body: (
      <>
        <h2>Approvals belong to Core</h2>
        <p>
          Core validates the tool request, captures the policy, associates
          approval with an immutable payload and waits for your decision.
          Approvals expire after five minutes and resolve once. Cancellation
          propagates to child tasks, and delegated tools obey ancestor
          permissions.
        </p>
        <p>
          New memories always require approval. Commands, file writes,
          live-browser actions and private-address text fetches ask by default.
          Per-tool policies can add restrictions. See{" "}
          <Link href="/docs/agent-tools/">Tools and approvals</Link>.
        </p>
        <h2>Approval is not a sandbox</h2>
        <p>
          Shell commands run with Core’s operating-system permissions. On an SSH
          target, they run as the configured remote user. Task budgets and
          file-tool boundaries do not isolate an approved command. Use a
          dedicated, unprivileged user for a remote Core.
        </p>
        <p>
          Pages, memory and command output remain untrusted model input. A model
          can still be misled. Review requests and results. The official CLIs
          are separate programs with their own capabilities and configuration;
          use trusted installations.
        </p>
        <h2>Browser boundaries</h2>
        <p>
          Each bot’s Chromium profile is temporary. Private destinations and
          downloads are blocked. Stop browser closes the process and clears its
          sign-ins. Closing the panel alone does not end the session.
        </p>
        <h2>Credentials and records</h2>
        <p>
          Frontend Core tokens stay in memory and are cleared on disconnect.
          Provider keys are encrypted at rest in Core with a separate{" "}
          <code>credentials.key</code> in the same directory. Access to both can
          recover them. This is not an operating-system keychain. Conversations
          and task output are plaintext.
        </p>
        <p>
          Back up the complete stopped data directory and workspace. Keep
          secrets out of URLs, logs and exported settings. The client requires
          HTTPS outside loopback and rejects embedded URL credentials.
        </p>
        <h2>Single-owner hosting</h2>
        <p>
          Core has no multi-user accounts or tenant isolation. Restrict its
          port, use authenticated HTTPS, trust only configured proxy peers and
          allow exact frontend origins. The static website does not host Core or
          store your provider keys.
        </p>
        <h2>Recovery and reporting</h2>
        <p>
          A restart interrupts active tasks and expires pending approvals.
          Review earlier effects before manually retrying. Do not remove a live
          workspace lock.
        </p>
        <p>
          No public security reporting address is configured. If you already
          have an established private channel with the maintainer, report
          concerns there without secrets. A public reporting route is still
          needed.
        </p>
      </>
    ),
  },
  {
    slug: "architecture",
    title: "How Kozmo fits together.",
    lead: "A desktop workspace, a Core you control and adapters for your existing AI accounts and model APIs.",
    group: "Configuration",
    body: (
      <>
        <h2>The desktop and Core</h2>
        <p>
          The app uses React, TypeScript and Vite inside a Tauri shell. The
          native shell starts bundled Core through a fixed bootstrap command.
          Core handles providers, browser sessions, task execution, approvals
          and storage.
        </p>
        <p>
          The same authenticated API supports local loopback and remote HTTPS
          deployments. The desktop can connect to either. Core is intended for
          one trusted workspace owner.
        </p>
        <h2>Conversations and work</h2>
        <p>
          Tools off sends a plain conversation to the chosen provider. Tools on
          runs Core’s task loop and streams activity into the conversation.
          Explicit tasks use the same loop. The model requests structured tools
          or delegation; Core checks permissions before execution.
        </p>
        <p>
          Kozmo’s chief instructions guide delegation to specialists. Child
          tools are limited by their own and ancestor policies. Parent
          cancellation propagates. After a restart, interrupted work needs a
          manual retry.
        </p>
        <h2>Storage and transport</h2>
        <p>
          Shared types define resources and stream events. The API client
          provides an authenticated HTTP adapter and a separate scripted demo
          adapter. Streams report response text, progress, tool activity,
          approvals and errors.
        </p>
        <p>
          Core persists workspace records in a versioned JSON snapshot. Provider
          secrets are encrypted with a separate key; ordinary records are
          plaintext. See <Link href="/docs/local/">Local hosting</Link> for
          backup and recovery.
        </p>
        <h2>The public website</h2>
        <p>
          The website is a separate Next.js static export. Its browser demo uses
          an earlier copy of the React workspace and a scripted adapter. It does
          not run a model, tools or the live Chromium browser. Hosting the
          static website does not deploy Core.
        </p>
        <h2>The source layout</h2>
        <CodeBlock>
          <code>
            {
              "apps/desktop/          React workspace and Tauri shell\napps/core/             Providers, tools, tasks and storage\npackages/ui/           Shared interface components\npackages/design-tokens/ Shared visual tokens\npackages/types/        Resource and stream types\npackages/api-client/   HTTP and demo adapters\ndocs/API.md            Backend contract\ndocs/HOSTING.md        Local and remote deployment"
            }
          </code>
        </CodeBlock>
        <p>
          The app and website are MIT licensed. Both source repositories are
          currently private. There is no claimed direct compatibility with
          Hermes Agent or another agent runtime; an integration needs an adapter
          that implements the contract.
        </p>
      </>
    ),
  },
];

const navTitles: Record<string, string> = {
  "getting-started": "Getting started",
  bots: "Your bots",
  "agent-tools": "Tools & approvals",
  browser: "Live browser",
  subscriptions: "AI accounts",
  install: "Build from source",
  connection: "Connect to Core",
  local: "Local hosting",
  docker: "Docker deployment",
  providers: "Model APIs",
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
      <div className="docs-layout wrap">
        <DocsNavigation
          current={page.slug}
          items={docPages.map((item) => ({
            slug: item.slug,
            title: navTitles[item.slug],
            group: item.group,
            href: docHref(item.slug),
          }))}
        />
        <article className="docs-article">
          <div className="docs-breadcrumb">
            <Link href="/docs/">Documentation</Link>
            <ChevronRight size={12} aria-hidden="true" />
            <span>{navTitles[page.slug]}</span>
          </div>
          <h1 id="content" tabIndex={-1}>
            {page.title}
          </h1>
          <p className="docs-lead">{page.lead}</p>
          <div className="prose">{page.body}</div>
          <Link
            className="doc-next"
            href={next ? docHref(next.slug) : "/demo/"}
            prefetch={next ? undefined : false}
          >
            <span>
              {next ? `Next: ${navTitles[next.slug]}` : "Open the browser demo"}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </article>
      </div>
    </SiteShell>
  );
}
