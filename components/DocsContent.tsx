import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { DocsNavigation } from "./DocsNavigation";
import { CodeBlock } from "./CodeBlock";
import { ProductFigure } from "./ProductFigure";
import { SiteShell } from "./SiteChrome";

export interface DocPage {
  slug: string;
  title: string;
  navTitle: string;
  lead: string;
  group: string;
  body: ReactNode;
}
export const docPages: DocPage[] = [
  {
    slug: "getting-started",
    title: "Get started with Kozmo.",
    navTitle: "Getting started",
    lead: "Start the app, let it find a container engine, connect a provider, and make your first bot.",
    group: "Start here",
    body: (
      <>
        <div className="doc-note">
          Kozmo is early. No installer is published yet and the source is not
          public yet. Linux is the platform tested for real.
        </div>
        <h2 id="what">What Kozmo is</h2>
        <p>
          Kozmo is a desktop app for a small team of AI bots. Each bot has a
          face, a job, an agent and model, and its own computer. You talk to a
          bot, it works on its computer, and you watch, steer and approve. Bots
          think with the AI subscriptions or API keys you already have.
        </p>
        <h2 id="start">1. Start the app</h2>
        <p>
          With access to the source and Node.js 22.13 or newer, run these two
          commands in the application folder. The first also downloads Electron.
        </p>
        <CodeBlock>
          <code>{"npm install\nnpm run dev"}</code>
        </CodeBlock>
        <p>
          <Link href="/docs/build-from-source/">Build from source</Link> covers
          packages for each platform and where your data is kept.
        </p>
        <h2 id="engine">2. Install a container engine</h2>
        <p>
          A bot’s own computer is an isolated container on your machine, so
          Kozmo needs a container engine such as Docker or Podman. It finds the
          usual ones by itself and looks again every few seconds, so starting
          the engine is enough. Without one, bots can still work in a folder on
          your machine, with no isolation.
        </p>
        <p>
          <Link href="/docs/container-engines/">
            Install a container engine
          </Link>{" "}
          has the steps for Linux, Windows and macOS.
        </p>
        <h2 id="first-run">3. Follow the first run</h2>
        <p>Kozmo offers three steps, and you can skip each one:</p>
        <ol>
          <li>
            <strong>Give each bot its own computer.</strong> Kozmo checks for a
            container engine and says what it found.
          </li>
          <li>
            <strong>Connect a subscription.</strong> Connect one provider now,
            or later from <strong>Connections</strong>.
          </li>
          <li>
            <strong>Make your first bot.</strong> Give it a face, a name and a
            job.
          </li>
        </ol>
        <p>
          The first bot with its own computer takes a few minutes: Kozmo
          downloads the computer’s base system and about 1.5 GB of tools
          (Node.js and every agent) once. The panel on the right shows each
          step. Later computers are ready in seconds.
        </p>
        <p>
          No subscription yet? OpenCode’s free models answer without any
          sign-in, so a bot that runs on OpenCode can talk to you right away.
        </p>
        <h2 id="hello">4. Say hello</h2>
        <p>
          Write in the message box and press <code>Enter</code> (
          <code>Shift Enter</code> for a new line). The bot’s reply shows its
          thoughts and each step it takes. Open its computer with the screen
          icon at the top right, or <code>Ctrl J</code> (<code>Cmd J</code> on
          macOS), to watch what it does there.
        </p>
        <ProductFigure shot="conversation" />
        <h2 id="next">Where to go next</h2>
        <ul>
          <li>
            <Link href="/docs/bots/">Bots</Link>: make, edit, order, archive and
            delete bots, and their memory.
          </li>
          <li>
            <Link href="/docs/computer/">A bot’s computer</Link>: isolation,
            shared folders, terminal and files, reset and erase.
          </li>
          <li>
            <Link href="/docs/connections/">Connections</Link>: what each
            provider’s subscription or API key unlocks.
          </li>
          <li>
            <Link href="/docs/security/">Security and limits</Link>: what
            isolation protects against, and what it does not.
          </li>
        </ul>
      </>
    ),
  },
  {
    slug: "bots",
    title: "Bots.",
    navTitle: "Bots",
    lead: "A bot has a face, a job, an agent to think with and a computer to work on. Each keeps its own conversations and memory.",
    group: "Using Kozmo",
    body: (
      <>
        <h2 id="create">Make a bot</h2>
        <p>
          Press the <strong>+</strong> next to <strong>Team</strong>, or{" "}
          <code>Ctrl Shift N</code>. The <strong>New bot</strong> dialog asks
          for:
        </p>
        <ul>
          <li>
            <strong>A face.</strong> Pick a shape, a face, a colour and an
            extra, or press <strong>Surprise me</strong>.
          </li>
          <li>
            <strong>Name, role and instructions.</strong> The instructions say
            what the bot is for and how it should work. Kozmo gives them to its
            agent at the start of every conversation.
          </li>
          <li>
            <strong>Computer.</strong> <strong>Its own computer</strong> is an
            isolated container and needs a container engine.{" "}
            <strong>This machine</strong> works in a folder on your machine, as
            you, with no isolation; you can choose the folder. See{" "}
            <Link href="/docs/computer/">A bot’s computer</Link>.
          </li>
          <li>
            <strong>Agent.</strong> What it runs on: Claude Code, Codex,
            OpenCode, Pi, Gemini CLI, or a custom agent, and a model, or the
            agent’s default.
          </li>
          <li>
            <strong>How much it may do alone.</strong> See{" "}
            <Link href="/docs/autonomy/">How much a bot may do alone</Link>.
          </li>
        </ul>
        <ProductFigure shot="newBot" />
        <h2 id="agents">Agents on this machine and custom agents</h2>
        <p>
          A bot with its own computer runs an agent from the tools Kozmo
          prepared there; nothing to install. A bot on this machine runs the
          agent program installed on your machine. The editor says whether it is
          installed and gives the command to install it when it is not.
        </p>
        <p>
          A <strong>custom agent</strong> is any program that speaks the Agent
          Client Protocol on its standard input and output. Give the command
          that starts it. Kozmo does not sign it in: sign the program in on its
          own.
        </p>
        <h2 id="memory">Memory</h2>
        <p>
          Each bot keeps a memory file, <code>MEMORY.md</code>, in its home
          folder. Its instructions tell it to read the file and keep it up to
          date. Read or edit it yourself under <strong>Memory</strong> in the
          bot’s settings (<code>Ctrl Shift E</code>).
        </p>
        <h2 id="conversations">Conversations</h2>
        <p>
          Each bot keeps its own conversations. <code>Ctrl N</code> starts a new
          one and <code>Ctrl E</code> lists the bot’s conversations, where you
          can rename, archive or delete them. A message you send while the bot
          works waits in a queue until it is done; <strong>Send now</strong>{" "}
          sends it at once. <code>Ctrl .</code> stops the bot.
        </p>
        <p>
          When a bot cannot answer, for example because its provider is not
          connected or the container engine is not running, the message box says
          why and what to do, and keeps your message.
        </p>
        <h2 id="team">The team</h2>
        <p>
          Bots are listed on the left in your order. Drag them, or use{" "}
          <code>Alt Shift ↑</code> and <code>Alt Shift ↓</code>, to reorder.
          Each one shows its state: ready, working, waiting for you, preparing
          its computer, or not connected when it truly cannot answer.
        </p>
        <h2 id="archive">Archive or delete</h2>
        <p>
          <strong>Archive</strong> hides a bot from the team and stops its
          computer. Everything is kept: undo from the notice, or restore it from{" "}
          <strong>Settings</strong>. <strong>Delete</strong> removes the bot,
          all its conversations and its computer for good; tick{" "}
          <strong>Also erase its files</strong> to delete its home folder too.
        </p>
        <p>
          Changing a bot’s agent, model, instructions or level of autonomy
          restarts its agent. Changing its provider also removes the old
          provider’s sign-in from its computer.
        </p>
      </>
    ),
  },
  {
    slug: "computer",
    title: "A bot’s computer.",
    navTitle: "A bot’s computer",
    lead: "Each bot works on a computer of its own: an isolated container with its own disk, or, if you choose, a folder on your machine.",
    group: "Using Kozmo",
    body: (
      <>
        <h2 id="isolated">Its own computer</h2>
        <p>
          By default a bot’s computer is a container: a small Linux system run
          by your container engine. It has its own disk, the home folder{" "}
          <code>/root</code>, which keeps the bot’s files, memory and agent
          settings across restarts and app updates. The bot is the administrator
          of that computer, so it can install software with <code>apt-get</code>
          , and it comes with Git, compilers, Python and the usual command-line
          tools.
        </p>
        <p>
          The bot reaches its own disk, the folders you share with it and the
          internet. It cannot see your other files, other bots’ computers or the
          container engine, and it cannot gain privileges on your machine. The
          container drops every privilege it does not need and is limited in
          memory and processes. See{" "}
          <Link href="/docs/security/">Security and limits</Link> for what this
          does not protect.
        </p>
        <h2 id="this-machine">Or this machine</h2>
        <p>
          A bot can instead work in a folder on your machine: by default one
          that Kozmo makes for it, or one you pick. It then runs as you, with no
          isolation, and can reach anything your account can. It asks first by
          default. Kozmo shows its paths from its folder, written <code>/</code>
          , and its terminal runs one line at a time.
        </p>
        <h2 id="panel">Open the computer</h2>
        <p>
          Press the screen icon at the top right of a conversation, or{" "}
          <code>Ctrl J</code> (<code>Cmd J</code> on macOS). The panel shows the
          computer’s state, its CPU, memory and disk, and four views:
        </p>
        <ul>
          <li>
            <strong>Activity</strong>: every command the bot ran and every file
            it changed, across conversations.
          </li>
          <li>
            <strong>Terminal</strong>: a full terminal on its computer, as root
            (<code>Ctrl Shift T</code>).
          </li>
          <li>
            <strong>Files</strong>: browse and preview its files, upload from
            your machine, download, create folders, rename and delete (
            <code>Ctrl Shift F</code>).
          </li>
          <li>
            <strong>Shared</strong>: the folders of your machine it may reach.
          </li>
        </ul>
        <ProductFigure shot="computer" />
        <ProductFigure shot="files" />
        <h2 id="shared">Shared folders</h2>
        <p>
          In <strong>Shared</strong>, choose a folder of your machine and a
          name. It appears inside the computer as <code>/shared/name</code>.
          Make it read only, so the bot can read but not change it, or let the
          bot change files; you can switch either way later. Changes apply the
          next time the computer starts, and what the bot installed survives the
          change.
        </p>
        <p>
          Files the bot creates in a shared folder belong to you. Kozmo’s own
          data folder and the folders that hold a container engine’s socket
          cannot be shared, and are hidden inside any folder you share.
        </p>
        <ProductFigure shot="sharedFolders" />
        <h2 id="controls">Stop, reset and erase</h2>
        <ul>
          <li>
            <strong>Stop</strong> and <strong>Start</strong>. A computer starts
            again by itself when its bot needs it.
          </li>
          <li>
            <strong>Reset</strong> rebuilds the computer and keeps its home
            folder: files, memory and settings stay; programs installed outside
            the home folder go. Use it when the computer misbehaves.
          </li>
          <li>
            <strong>Erase</strong> deletes everything on it, including the bot’s
            memory and its agent’s own history and settings, and starts again
            empty. Conversations stay in Kozmo, and shared folders are not
            touched. You type the bot’s name to confirm.
          </li>
        </ul>
        <p>
          In <strong>Settings → Computers</strong>, choose when idle computers
          stop (after 15 minutes to 4 hours, or never), and whether they keep
          running when Kozmo quits. Bots do not work while Kozmo is closed.
        </p>
        <h2 id="engine">When the engine stops</h2>
        <p>
          If the container engine stops, Kozmo says so; bots with their own
          computer wait until it is back. Start it again and Kozmo notices by
          itself. A computer that was stopped or removed behind Kozmo’s back is
          started or rebuilt, with its home folder, the next time it is needed.
        </p>
      </>
    ),
  },
  {
    slug: "connections",
    title: "Connections.",
    navTitle: "Connections",
    lead: "Bots think with the AI subscriptions and API keys you already have. Connect each provider once; every bot that uses it gets access.",
    group: "Using Kozmo",
    body: (
      <>
        <p>
          Open <strong>Connections</strong> at the bottom of the team. Each
          provider lists the ways it can connect, what each one unlocks and
          which kind of computer it serves. A provider’s sign-in is only ever
          given to that provider’s agent.
        </p>
        <ul>
          <li>
            <strong>Subscription.</strong> <strong>Sign in</strong> runs the
            provider’s own sign-in program in a short-lived container, beside
            its link and one-time code. It needs the container engine.
            Cancelling leaves nothing behind.
          </li>
          <li>
            <strong>API key.</strong> Paste it once. Kozmo keeps it encrypted
            with your system keychain. On Linux without a keychain, Kozmo
            refuses to store it rather than keep it in plain text.
          </li>
          <li>
            <strong>Already signed in on this machine.</strong> For bots on this
            machine, Kozmo can use the sign-in of the agent program installed
            there. It never reads or copies that program’s files.
          </li>
        </ul>
        <p>
          A connection reads <strong>Signed in, not verified yet</strong> until
          a bot has answered with it: no provider can check a sign-in without
          using it. <strong>Disconnect</strong> removes the credential
          everywhere, including every bot’s computer.
        </p>
        <ProductFigure shot="connections" />
        <h2 id="claude-code">Claude Code</h2>
        <p>
          <strong>Subscription:</strong> Claude Pro, Max, Team and Enterprise.{" "}
          <strong>Sign in</strong> shows a link; sign in there, paste the code
          into the terminal, and Kozmo keeps the token it prints. You can also
          paste a token from <code>claude setup-token</code>.{" "}
          <strong>API key:</strong> an Anthropic API key.
        </p>
        <h2 id="codex">Codex</h2>
        <p>
          <strong>Subscription:</strong> a ChatGPT plan (Plus, Pro, Business,
          Edu and Enterprise). <strong>Sign in</strong> shows a link and a
          one-time code to enter there. Device sign-in must be allowed in
          ChatGPT’s security settings. <strong>API key:</strong> an OpenAI API
          key.
        </p>
        <p>
          In its own computer, a Codex bot always works on its own: Codex’s own
          sandbox cannot start inside a container.
        </p>
        <h2 id="opencode">OpenCode</h2>
        <p>
          <strong>No sign-in:</strong> OpenCode’s free models answer without any
          account. <strong>Subscription:</strong> ChatGPT Plus and Pro, GitHub
          Copilot or OpenCode Zen; choose in the terminal, then follow the link.
          OpenCode does not accept a Claude subscription.{" "}
          <strong>API key:</strong> Anthropic, OpenAI, OpenRouter or Gemini;
          Kozmo recognises which from the key.
        </p>
        <ProductFigure shot="opencodeReal" className="compact-shot" />
        <h2 id="pi">Pi</h2>
        <p>
          <strong>Subscription:</strong> Claude Pro and Max, ChatGPT Plus and
          Pro, or GitHub Copilot; choose in the terminal, then follow the link.{" "}
          <strong>API key:</strong> Anthropic, OpenAI, OpenRouter or Gemini.
        </p>
        <p>
          Pi has no way to ask before it acts, so a Pi bot always works on its
          own. Kozmo reaches Pi through a community adapter.
        </p>
        <h2 id="gemini-cli">Gemini CLI</h2>
        <p>
          <strong>Subscription:</strong> a Google account (Google AI Pro and
          Ultra, Gemini Code Assist). Choose{" "}
          <strong>Sign in with Google</strong>, follow the link and paste the
          code. <strong>API key:</strong> a Gemini API key.
        </p>
        <h2 id="shared-sign-in">One sign-in per provider</h2>
        <p>
          There is one connection per provider, shared by every bot that uses
          it, with that account’s plan, limits and costs. Inside a bot’s
          computer, the agent can read its provider’s credential, and so can the
          bot. For Codex, OpenCode and Pi the sign-in is one file shared by all
          their bots, so any of those bots can read it.
        </p>
        <h2 id="unverified">What is not verified yet</h2>
        <p>
          Each subscription sign-in has been tested up to the step where a real
          account is needed. Whether each one then works from a bot’s computer
          has not been confirmed with a real account yet. A real conversation
          has been run with OpenCode’s free models.
        </p>
      </>
    ),
  },
  {
    slug: "autonomy",
    title: "How much a bot may do alone.",
    navTitle: "How much it may do alone",
    lead: "Choose, for each bot, whether it asks before it changes files and runs commands. Answer its questions in the conversation.",
    group: "Using Kozmo",
    body: (
      <>
        <h2 id="levels">Three levels</h2>
        <ul>
          <li>
            <strong>Asks first</strong>: asks before it changes files and before
            it runs commands.
          </li>
          <li>
            <strong>Edits on its own</strong>: changes files freely, asks before
            it runs commands.
          </li>
          <li>
            <strong>Works on its own</strong>: never asks.
          </li>
        </ul>
        <p>
          A bot with its own computer works on its own by default: the computer
          is the boundary. A bot on this machine asks first by default, and that
          is the level to keep for it.
        </p>
        <h2 id="answer">Answer a question</h2>
        <p>
          When a bot asks, its question appears in the conversation and the bot
          shows <strong>Waiting for you</strong> in the team. Choose{" "}
          <strong>Allow once</strong>, <strong>Always allow</strong> or{" "}
          <strong>Deny</strong>, or press <code>Y</code>, <code>A</code> or{" "}
          <code>N</code>. <code>Ctrl Shift A</code> goes to the question waiting
          for you.
        </p>
        <ProductFigure shot="approval" />
        <h2 id="agents">What each agent supports</h2>
        <p>
          The bot editor only offers the levels the chosen agent honours on that
          kind of computer, and says why when some are missing.
        </p>
        <ul>
          <li>
            <strong>Claude Code</strong>, <strong>OpenCode</strong> and{" "}
            <strong>Gemini CLI</strong>: all three levels.
          </li>
          <li>
            <strong>Codex</strong>: works on its own in its own computer, where
            its sandbox cannot start; all three levels on this machine.
          </li>
          <li>
            <strong>Pi</strong>: always works on its own. It has no way to ask.
          </li>
          <li>
            <strong>Custom agent</strong>: every level is offered; whether the
            agent honours it is up to the agent.
          </li>
        </ul>
        <p>
          OpenCode asking before each command in its own computer was tested
          with a real conversation. Questions from Claude Code, Codex and Gemini
          CLI need a working model to observe and have not been tested yet.
        </p>
      </>
    ),
  },
  {
    slug: "container-engines",
    title: "Install a container engine.",
    navTitle: "Container engines",
    lead: "A container engine runs the isolated computers of your bots. Kozmo works with any engine that offers Docker’s API, and finds it by itself.",
    group: "Set up",
    body: (
      <>
        <p>
          A container engine runs small, isolated Linux systems, called
          containers, on your machine. Kozmo gives each bot one as its computer.
          It only needs the engine installed and running; it looks again every
          few seconds, or press <strong>Check again</strong>.{" "}
          <strong>Settings</strong> shows which engine Kozmo uses, whether it
          runs without administrator rights (“Rootless”), and, when none is
          found, every place Kozmo looked. If you set an engine address there,
          Kozmo uses only that one.
        </p>
        <p>
          The first computer downloads about 1.5 GB of tools into the engine,
          once.
        </p>
        <h2 id="linux">Linux</h2>
        <p>
          Use <strong>Podman</strong>, rootless with no administrator rights
          while it runs, or <strong>Docker Engine</strong>.
        </p>
        <ul>
          <li>
            Debian and Ubuntu: <code>sudo apt install podman</code>, or{" "}
            <code>sudo apt install docker.io</code>.
          </li>
          <li>
            Fedora: Podman comes with Fedora Workstation, otherwise{" "}
            <code>sudo dnf install podman</code>; or{" "}
            <code>sudo dnf install moby-engine</code>.
          </li>
          <li>
            Arch: <code>sudo pacman -S podman</code>, or{" "}
            <code>sudo pacman -S docker</code>.
          </li>
        </ul>
        <p>Then start it. For Podman, as yourself, without sudo:</p>
        <CodeBlock>
          <code>{"systemctl --user enable --now podman.socket"}</code>
        </CodeBlock>
        <p>For Docker, then log out and back in:</p>
        <CodeBlock>
          <code>
            {
              "sudo systemctl enable --now docker.socket\nsudo usermod -aG docker $USER"
            }
          </code>
        </CodeBlock>
        <p>
          Being in the <code>docker</code> group is equivalent to having
          administrator rights. Rootless Podman or rootless Docker is the safer
          choice: with a rootful engine, files a bot creates in a shared folder
          belong to root until Kozmo hands them back after each turn, and a bot
          that can write to a shared folder is only as safe as the bot. See{" "}
          <Link href="/docs/security/#rootful">Security and limits</Link>.
        </p>
        <h2 id="macos">macOS</h2>
        <p>
          Install one of <strong>Docker Desktop</strong>,{" "}
          <strong>OrbStack</strong>, <strong>Podman Desktop</strong> (then
          create and start a Podman machine) or <strong>Colima</strong> (
          <code>brew install colima docker</code>, then{" "}
          <code>colima start</code>). Start it before Kozmo, or press{" "}
          <strong>Check again</strong> once Kozmo runs.
        </p>
        <h2 id="windows">Windows</h2>
        <p>
          Containers on Windows run inside WSL 2, Windows’ built-in Linux
          environment. Open PowerShell as administrator, run{" "}
          <code>wsl --install</code> and restart. Then install{" "}
          <strong>Docker Desktop</strong>, keeping “Use WSL 2” selected, or{" "}
          <strong>Podman Desktop</strong>, and create and start a Podman
          machine. Start it before Kozmo, or press <strong>Check again</strong>.
        </p>
        <div className="doc-note">
          Kozmo has been tested with Docker Engine and rootless Podman on Linux.
          Docker Desktop, OrbStack, Colima, Podman machines and Windows are
          supported from their documentation and have not been tested yet.
        </div>
      </>
    ),
  },
  {
    slug: "build-from-source",
    title: "Build from source.",
    navTitle: "Build from source",
    lead: "No installer is published yet. With access to the source, run Kozmo with Node.js, or build unsigned installers for your platform.",
    group: "Set up",
    body: (
      <>
        <div className="doc-note">
          The source repository is not public yet. These steps are for people
          who have access to it.
        </div>
        <h2 id="run">Run it</h2>
        <p>
          You need Node.js 22.13 or newer and npm. <code>npm install</code> also
          downloads Electron.
        </p>
        <CodeBlock>
          <code>{"npm install\nnpm run dev"}</code>
        </CodeBlock>
        <p>
          A development build also offers a <strong>Fake agent</strong>: a
          scripted agent for trying the app without any account.
        </p>
        <h2 id="package">Build installers</h2>
        <CodeBlock>
          <code>{"npm run package"}</code>
        </CodeBlock>
        <p>
          This builds unsigned installers into <code>release/</code>, for the
          platform you run it on:
        </p>
        <ul>
          <li>
            <strong>Linux</strong>: AppImage, deb, rpm and pacman packages for
            x64 and arm64. The rpm needs <code>rpmbuild</code>.
          </li>
          <li>
            <strong>Windows</strong>: an installer and a portable zip, one
            architecture per run.
          </li>
          <li>
            <strong>macOS</strong>: a dmg and a zip for x64 and arm64, built on
            macOS only.
          </li>
        </ul>
        <h2 id="platforms">Platforms</h2>
        <p>
          Kozmo is made for Linux, including Arch, Windows 10 and 11, and macOS
          12 and later, on x86-64 and arm64. Linux is the platform tested for
          real; Windows and macOS have not been tried on a real machine yet.
        </p>
        <ul>
          <li>
            <strong>Linux.</strong> Kozmo keeps keys in your desktop’s keychain:
            GNOME Keyring or KWallet. On a minimal window manager, install{" "}
            <code>gnome-keyring</code> and start it when you log in. If the
            window does not appear under Wayland, start Kozmo with{" "}
            <code>--ozone-platform=x11</code>.
          </li>
          <li>
            <strong>Windows.</strong> Until builds are signed, SmartScreen warns
            about an unrecognised app: choose <strong>More info</strong>, then{" "}
            <strong>Run anyway</strong>.
          </li>
          <li>
            <strong>macOS.</strong> Until builds are signed and notarised, macOS
            refuses to open the app the first time. Choose{" "}
            <strong>Open Anyway</strong> in System Settings → Privacy &amp;
            Security.
          </li>
        </ul>
        <h2 id="data">Where your data lives</h2>
        <p>
          Your bots, conversations, settings and logs are kept in one folder,
          which uninstalling leaves in place: <code>~/.config/Kozmo</code> on
          Linux, <code>%APPDATA%\Kozmo</code> on Windows and{" "}
          <code>~/Library/Application Support/Kozmo</code> on macOS. Delete it
          to remove them.
        </p>
        <p>
          Each bot’s computer lives in your container engine: a container named{" "}
          <code>kozmo-…</code> and volumes for its home folder and tools.{" "}
          <strong>Erase</strong> removes one bot’s. To remove them all, quit
          Kozmo and run, with <code>podman</code> in place of{" "}
          <code>docker</code> if you use Podman:
        </p>
        <CodeBlock>
          <code>
            {
              "docker rm -f $(docker ps -aq --filter label=app.kozmo.managed)\ndocker volume rm $(docker volume ls -q --filter label=app.kozmo.managed)"
            }
          </code>
        </CodeBlock>
        <h2 id="updates">Updates</h2>
        <p>Kozmo does not update itself, and no release is published yet.</p>
      </>
    ),
  },
  {
    slug: "security",
    title: "Security and limits.",
    navTitle: "Security and limits",
    lead: "What a bot’s own computer protects against, what it does not, and what is not tested yet.",
    group: "Reference",
    body: (
      <>
        <h2 id="protects">What isolation protects</h2>
        <p>
          A bot with its own computer runs in a hardened container. It reaches
          only its own disk, the folders you share with it and the internet. It
          cannot see your other files, other bots’ computers or the container
          engine, and it cannot gain privileges on your machine.
        </p>
        <h2 id="does-not">What it does not protect</h2>
        <ul>
          <li>
            <strong>Shared folders.</strong> A bot can change or delete what you
            let it change.
          </li>
          <li>
            <strong>Your accounts.</strong> The bot uses your subscription or
            key, and anything it can do with them, and their costs, are yours. A
            provider’s credential can be read by that provider’s agent inside
            the bot’s computer; for Codex, OpenCode and Pi, by every bot of that
            provider.
          </li>
          <li>
            <strong>The internet.</strong> A bot can download, upload and call
            services like any program.
          </li>
          <li>
            <strong>Bugs in the container engine or the kernel.</strong>{" "}
            Isolation is only as strong as they are.
          </li>
        </ul>
        <p>
          A bot <strong>on this machine</strong> has no isolation at all: it
          runs as you and can reach anything your account can. Keep it on{" "}
          <strong>Asks first</strong>.
        </p>
        <h2 id="rootful">Rootful engines and shared folders</h2>
        <p>
          With a rootful engine on Linux, such as Docker Engine or Podman run as
          root, files a bot creates in a shared folder belong to root on your
          machine. Kozmo hands them back to you after each turn and clears any
          set-user and set-group bits. Between two of these clean-ups, a bot
          could leave a program there that runs as root on your machine. On a
          rootful engine, let only a bot you trust change a shared folder, or
          use rootless Podman or rootless Docker.
        </p>
        <h2 id="kozmo">What Kozmo itself does</h2>
        <ul>
          <li>
            Keys and tokens are encrypted with your system keychain and never
            shown to the interface again.
          </li>
          <li>
            Kozmo has no account and no telemetry, and passes no model traffic
            through a server of its own. Only the agent programs and the
            container engine reach the internet.
          </li>
          <li>
            What a bot sends is shown as data, never run by the interface. Links
            it sends open in your browser only for <code>https</code>,{" "}
            <code>http</code> and <code>mailto</code>.
          </li>
          <li>
            Kozmo only lists, changes or removes the containers and volumes it
            created itself.
          </li>
        </ul>
        <h2 id="untested">Not tested yet</h2>
        <ul>
          <li>No installer is published or signed.</li>
          <li>
            Windows, macOS, Docker Desktop, OrbStack, Colima and Podman
            machines.
          </li>
          <li>
            Each subscription working from a bot’s computer: the sign-ins are
            tested up to the step that needs a real account.
          </li>
          <li>
            Questions from Claude Code, Codex and Gemini CLI before they act,
            and whether Claude Code, Codex, Pi and Gemini CLI follow a bot’s
            instructions.
          </li>
        </ul>
      </>
    ),
  },
];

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
            title: item.navTitle,
            group: item.group,
            href: docHref(item.slug),
          }))}
        />
        <article className="docs-article">
          <div className="docs-breadcrumb">
            <Link href="/docs/">Documentation</Link>
            <ChevronRight size={12} aria-hidden="true" />
            <span>{page.navTitle}</span>
          </div>
          <h1 id="content" tabIndex={-1}>
            {page.title}
          </h1>
          <p className="docs-lead">{page.lead}</p>
          <div className="prose">{page.body}</div>
          <Link
            className="doc-next"
            href={next ? docHref(next.slug) : "/download/"}
          >
            <span>
              {next ? `Next: ${next.navTitle}` : "Download and what is coming"}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </article>
      </div>
    </SiteShell>
  );
}
