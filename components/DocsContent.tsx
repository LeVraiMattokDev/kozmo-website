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
    lead: "Build the desktop app, let the first-launch setup find your agent CLIs, open a project and send your first message.",
    group: "Start here",
    body: (
      <>
        <div className="doc-note">
          Kozmo is in beta. There is no published installer, and source access
          is currently private. Linux is the tested platform.
        </div>
        <h2 id="what">What Kozmo is</h2>
        <p>
          Kozmo is a desktop app for the coding agents you already use. It opens
          local projects and runs installed CLIs for Claude Code, Codex, Cursor,
          Grok Build, OpenCode, Antigravity, Pi, omp, fx and Devin. The models
          come from your own provider sign-ins. Kozmo Cloud adds optional paid
          models through a Kozmo account.
        </p>
        <h2 id="build">1. Build the app</h2>
        <p>
          With source access, install Node.js 20 or newer, a stable Rust
          toolchain and your platform’s Tauri prerequisites. Then, from the root
          of the application repository:
        </p>
        <CodeBlock>
          <code>{"npm ci\nnpm run tauri dev"}</code>
        </CodeBlock>
        <p>
          See <Link href="/docs/build-from-source/">Build from source</Link> for
          platform details and packages.
        </p>
        <h2 id="setup">2. Follow the first-launch setup</h2>
        <p>
          The first time Kozmo starts with a new profile, it opens{" "}
          <strong>Set up Kozmo</strong>. It takes three steps:
        </p>
        <ol>
          <li>
            <strong>Agents.</strong> Kozmo lists the supported agent CLIs it
            finds on the computer, with the sign-in command for each one, such
            as <code>claude auth login</code> or <code>codex login</code>. For
            the others it shows the install command where the provider documents
            one, or a link to the provider’s guide. Install one in a terminal,
            then choose <strong>Check again</strong>. Kozmo checks that a CLI is
            installed, not that you are signed in to it.
          </li>
          <li>
            <strong>Project.</strong> Open the folder you want to work in.
          </li>
          <li>
            <strong>Start.</strong> Kozmo opens a first session in that project
            on an agent it found.
          </li>
        </ol>
        <ProductFigure shot="setup" className="compact-shot" />
        <p>
          One agent is enough. With none installed, you can still open a project
          and use the editor, notes and terminal, or sign in to{" "}
          <Link href="/docs/kozmo-cloud/">Kozmo Cloud</Link> to use paid models
          instead. <strong>Skip setup</strong> closes it. Reopen it later with{" "}
          <strong>Open setup</strong> in <strong>Settings → Providers</strong>{" "}
          or <strong>Set up Kozmo</strong> in the command palette. A profile
          that was already in use does not see it.{" "}
          <Link href="/docs/providers/">Provider setup</Link> covers each
          agent’s sign-in.
        </p>
        <h2 id="first-session">3. Send your first message</h2>
        <p>
          Choose a model in the composer and send a message. Each tab is a
          session. Open more project folders from the sidebar, and split panes
          to work with sessions side by side.
        </p>
        <ProductFigure shot="workspace" />
        <h2 id="next">Where to go next</h2>
        <ul>
          <li>
            <Link href="/docs/sessions/">Projects and sessions</Link>: tabs,
            panes, permission modes, skills and the command palette.
          </li>
          <li>
            <Link href="/docs/source-control/">
              Worktrees and source control
            </Link>
            : parallel tasks, branches, commits, merge conflicts and pull
            requests.
          </li>
          <li>
            <Link href="/docs/review/">Review and editor</Link>: diffs, line
            comments, code navigation, blame and file history.
          </li>
          <li>
            <Link href="/docs/komets/">Komets</Link>: experimental agents that
            work across your projects.
          </li>
        </ul>
        <h2 id="missing">Know what is missing</h2>
        <p>
          macOS and Windows have not been validated on real machines yet.
          Automatic updates stay off until signed releases are published. Komets
          and remote sessions are experimental. Kozmo is still early; if
          something breaks, expect rough edges.
        </p>
      </>
    ),
  },
  {
    slug: "providers",
    title: "Set up your agents.",
    navTitle: "Providers",
    lead: "Kozmo runs the agent CLIs installed on your machine. The sign-in you choose decides which account, limits and billing apply.",
    group: "Start here",
    body: (
      <>
        <p>
          Install at least one supported agent on the machine that runs your
          sessions, then sign in. Kozmo runs the installed CLI or connects to
          its local server. If you use an environment variable for a key, export
          it in the environment that launches Kozmo or the CLI.
        </p>
        <p>
          On a new profile, the{" "}
          <Link href="/docs/#setup">first-launch setup</Link> shows which
          supported CLIs are installed. Reopen it with{" "}
          <strong>Open setup</strong> in <strong>Settings → Providers</strong>.
          If you installed a CLI somewhere Kozmo does not look, set its path on
          the same page.
        </p>
        <h2 id="supported">Supported agents</h2>
        <ul>
          <li>
            <strong>Claude Code.</strong> Run <code>claude auth login</code>, or
            set <code>ANTHROPIC_API_KEY</code> for direct API billing.
          </li>
          <li>
            <strong>Codex.</strong> Run <code>codex login</code> with an
            eligible ChatGPT account, or <code>codex login --with-api-key</code>{" "}
            for OpenAI Platform billing.
          </li>
          <li>
            <strong>Cursor CLI.</strong> Run <code>agent login</code>, or set{" "}
            <code>CURSOR_API_KEY</code>.
          </li>
          <li>
            <strong>Grok Build.</strong> Run <code>grok login --oauth</code>, or
            set <code>XAI_API_KEY</code>.
          </li>
          <li>
            <strong>OpenCode.</strong> Run <code>opencode auth login</code> and
            choose a model provider.
          </li>
          <li>
            <strong>Antigravity.</strong> macOS and Linux only. Run{" "}
            <code>agy</code> to sign in with an eligible Google account.
          </li>
          <li>
            <strong>Pi</strong> and <strong>omp.</strong> Use{" "}
            <code>/login</code> inside the CLI to choose a provider and
            credential.
          </li>
          <li>
            <strong>fx.</strong> Kozmo’s sign-in action runs{" "}
            <code>fx login vercel</code>. An AI Gateway key also works.
          </li>
          <li>
            <strong>Devin CLI.</strong> Run <code>devin auth login</code> with
            an account that has CLI access.
          </li>
        </ul>
        <p>
          Follow each maker’s installation guide for platform requirements. A
          plan’s eligibility for a given CLI is set by its provider, not by
          Kozmo.
        </p>
        <h2 id="accounts">Several accounts</h2>
        <p>
          In <strong>Settings → Providers</strong>, add separate accounts for
          Claude Code and Codex. Each named profile keeps its own credential
          store, and Kozmo clears an inherited API key for those profiles.
          Switch accounts from the usage control in the footer, which also shows
          your usage windows and reset times.
        </p>
        <ProductFigure shot="providers" />
        <h2 id="default">Default model</h2>
        <p>
          The model picker starts with your current provider and can list the
          other enabled providers. <strong>Use by default</strong> sets the
          starting model for new conversations.
        </p>
        <h2 id="cloud">Kozmo Cloud</h2>
        <p>
          When your Kozmo account can use a paid model, it also appears in the
          picker under <strong>Kozmo Cloud</strong>. See{" "}
          <Link href="/docs/kozmo-cloud/">Kozmo Cloud and credits</Link>.
        </p>
      </>
    ),
  },
  {
    slug: "sessions",
    title: "Projects and sessions.",
    navTitle: "Projects and sessions",
    lead: "Open a project folder, work in tabs and panes, and choose how much an agent may do on its own.",
    group: "Using Kozmo",
    body: (
      <>
        <h2 id="projects">Projects</h2>
        <p>
          A project is a folder on your computer. Open one with{" "}
          <code>Ctrl / ⌘ O</code> or the <strong>+</strong> next to Projects.
          Each project keeps its own sessions, which you can sort into sidebar
          folders, archive or delete.
        </p>
        <h2 id="tabs">Tabs and panes</h2>
        <p>
          Each tab is a session. <code>Ctrl / ⌘ T</code> opens a new one.{" "}
          <code>Ctrl / ⌘ D</code> splits the pane to the right and{" "}
          <code>Ctrl / ⌘ Shift D</code> splits it down, so you can follow
          several sessions at once. <code>Ctrl / ⌘ Shift N</code> opens a new
          window.
        </p>
        <h2 id="composer">The composer</h2>
        <p>
          Choose the agent, model and reasoning effort for the session, then the
          permission mode. Type <code>@</code> to mention a file or note and{" "}
          <code>/</code> for skills and slash commands. The <strong>+</strong>{" "}
          menu attaches files and images and switches to Plan mode where the
          agent supports it. A message sent while the agent is working can be
          queued or used to steer the current turn.
        </p>
        <h2 id="permissions">Permission modes</h2>
        <p>
          <strong>Supervised</strong> asks before the agent acts.{" "}
          <strong>Auto-accept edits</strong>, <strong>Auto</strong> and{" "}
          <strong>Full access</strong> let it do more on its own, depending on
          what the agent supports. Agents run as your user account and Kozmo
          adds no sandbox of its own, so choose the mode before you send.
        </p>
        <h2 id="skills">Skills and MCP</h2>
        <p>
          <strong>Settings → Skills</strong> finds skill files in your project,
          personal and agent folders, and can create a starter{" "}
          <code>SKILL.md</code>. <strong>Settings → MCP</strong> finds MCP
          servers across your agents and manages their connections.
        </p>
        <h2 id="notes">Notes and search</h2>
        <p>
          Notes live beside your sessions. Mention one with <code>@</code> to
          give an agent its contents. <code>Ctrl / ⌘ K</code> searches files,
          conversations, messages and projects. <code>Ctrl / ⌘ P</code> goes to
          a file and <code>Ctrl / ⌘ Shift P</code> opens the command palette.
        </p>
        <h2 id="operator">Let an agent drive Kozmo</h2>
        <p>
          Start a message with <code>/operator</code> to give the agent access
          to Kozmo in that thread. It can list models, open sessions in tabs or
          split panes, send follow-ups, manage worktrees, organise sessions in
          folders and read your notes. It can act only during an active turn,
          and other threads get no access.
        </p>
        <CodeBlock>
          <code>
            {
              "/operator start two Codex sessions: one to inspect the API and one to review the UI"
            }
          </code>
        </CodeBlock>
        <h2 id="shortcuts">Useful shortcuts</h2>
        <ul>
          <li>
            <code>Ctrl / ⌘ ,</code> opens Settings.
          </li>
          <li>
            <code>Ctrl / ⌘ .</code> switches the model.
          </li>
          <li>
            <code>Ctrl / ⌘ `</code> opens a terminal; <code>Ctrl / ⌘ J</code>{" "}
            toggles the terminal dock.
          </li>
          <li>
            <code>Ctrl / ⌘ B</code> toggles the sidebar.
          </li>
        </ul>
        <p>
          <strong>Settings → Keybindings</strong> lists every shortcut.
        </p>
      </>
    ),
  },
  {
    slug: "source-control",
    title: "Worktrees and source control.",
    navTitle: "Worktrees and Git",
    lead: "Give parallel tasks their own checkout, then manage branches, commits, merge conflicts and pull requests without leaving the app.",
    group: "Using Kozmo",
    body: (
      <>
        <h2 id="worktrees">Worktrees for parallel tasks</h2>
        <p>
          Two agents editing the same checkout get in each other’s way. Before
          the first message, choose <strong>Worktree</strong> under the composer
          to run the session in a separate Git worktree. Create one on a new or
          existing branch, or pick one that already exists. Once the
          conversation starts, its worktree is fixed; start a new session to use
          another.
        </p>
        <p>
          <strong>Settings → Worktrees</strong> lists the worktrees of each
          project.
        </p>
        <h2 id="branches">Branches</h2>
        <p>
          The branch picker searches local and remote branches, creates a local
          branch and switches the current checkout when it is clean and the
          project’s sessions are idle.
        </p>
        <h2 id="commit">Changes and commits</h2>
        <p>
          The <strong>Changes</strong> panel lists modified files. Open a file
          to see its diff, stage or discard changes, write a commit message or
          generate one, and commit. Push from the same panel.
        </p>
        <ProductFigure shot="changes" />
        <h2 id="conflicts">Merge conflicts</h2>
        <p>
          When a merge, rebase, cherry-pick or revert stops on conflicts,{" "}
          <strong>Changes</strong> says which operation is in progress and how
          many files are left, and lists the conflicted files above your other
          changes. <strong>Continue</strong> finishes the operation once every
          file is resolved, <strong>Abort</strong> undoes it after asking, and
          during a rebase <strong>Skip</strong> leaves the current commit out.
        </p>
        <p>
          Open a conflicted file to resolve it. Both sides are labelled with
          their real branch or commit names. For each conflict, accept the
          current or the incoming side, or both in either order; or accept one
          side for the whole file. <strong>Edit in Editor</strong> opens the
          file with its markers, and <strong>Save and Mark Resolved</strong>{" "}
          stages the result. A file deleted on one side, or a binary file, is
          resolved as a whole: keep one version or delete the file.
        </p>
        <ProductFigure shot="conflicts" />
        <p>
          <strong>Resolve with Agent</strong> asks the agent in the current
          session to resolve the files that are left. <strong>Stage All</strong>
          , <strong>Unstage All</strong> and <strong>Discard All</strong> leave
          conflicted files alone. Conflicts in a project on a remote machine
          work the same way once its Kozmo Host is up to date; with an older
          host, <strong>Changes</strong> says so instead of showing them.
        </p>
        <h2 id="history">History graph</h2>
        <p>
          The <strong>History</strong> tab draws the commit graph with branches
          and remotes. Open a commit to read its diff. To see the commits that
          changed one file, use{" "}
          <Link href="/docs/review/#file-history">file history</Link> in the
          editor.
        </p>
        <h2 id="pull-requests">Pull requests</h2>
        <p>
          Kozmo creates, merges, closes and reopens GitHub pull requests through
          the GitHub CLI. Install <code>gh</code> and run{" "}
          <code>gh auth login</code> first. The{" "}
          <Link href="/docs/inbox/">inbox</Link> shows your pull requests and
          their checks.
        </p>
      </>
    ),
  },
  {
    slug: "review",
    title: "Review and edit.",
    navTitle: "Review and editor",
    lead: "Read what the agent did, comment on a line, and edit, navigate and trace files yourself when that is quicker.",
    group: "Using Kozmo",
    body: (
      <>
        <h2 id="transcript">Follow the work</h2>
        <p>
          The transcript folds the agent’s steps into a short summary, such as
          the files it read, the commands it ran and the files it edited. Expand
          it to see each step and its output.
        </p>
        <h2 id="diffs">Read the diffs</h2>
        <p>
          Open a changed file from the transcript or the Changes panel to read
          its diff. <strong>Settings → Chat</strong> chooses whether diffs open
          in the editor or in a unified view.
        </p>
        <h2 id="comments">Comment on a line</h2>
        <p>
          Click a line in a diff and write a comment. Kozmo adds it to the chat
          with the file and line, so the agent knows exactly what you mean.
        </p>
        <h2 id="editor">The editor</h2>
        <p>
          The <strong>Explorer</strong> sidebar shows the project’s files. Open
          a text file in an editor tab, change it and save. Create, rename and
          delete files from the same tree. <code>Ctrl / ⌘ P</code> goes to a
          file and <code>Ctrl / ⌘ Shift F</code> finds text across the project.
        </p>
        <h2 id="navigation">Code navigation</h2>
        <p>
          <strong>Go to Definition</strong> (<code>F12</code>, or{" "}
          <code>Ctrl / ⌘</code> and click) opens the definition of the symbol
          under the caret, or a short list when there are several.{" "}
          <strong>Find References</strong> (<code>Shift F12</code>) lists every
          use, grouped by file. <strong>Go Back</strong> (
          <code>Ctrl Alt -</code>, <code>Ctrl Option -</code> on macOS) returns
          to where you were. Both are also in the selection toolbar and the
          command palette, and all three keys can be changed in{" "}
          <strong>Settings → Keybindings</strong>.
        </p>
        <ProductFigure shot="references" />
        <p>
          Kozmo asks the language server already installed on your computer for
          the file’s language, and starts it on the first request. Hovering a
          symbol then shows its signature and documentation. The editor footer
          names the server that serves the file.
        </p>
        <ul>
          <li>
            <strong>TypeScript and JavaScript:</strong>{" "}
            <code>typescript-language-server</code>
          </li>
          <li>
            <strong>Rust:</strong> <code>rust-analyzer</code>
          </li>
          <li>
            <strong>Python:</strong> <code>pyright</code>,{" "}
            <code>basedpyright</code> or <code>pylsp</code>
          </li>
          <li>
            <strong>Go:</strong> <code>gopls</code>
          </li>
          <li>
            <strong>C and C++:</strong> <code>clangd</code>
          </li>
        </ul>
        <p>
          Kozmo never installs a server. Without one, it falls back to the
          file’s syntax and relative imports, then to a project search whose
          results are labelled <strong>Possible definitions</strong> or{" "}
          <strong>Possible references</strong>. Remote projects always use this
          fallback. A language server may run the project’s own code, such as
          build scripts; <strong>Settings → Chat → Language servers</strong>{" "}
          turns them off. See{" "}
          <Link href="/docs/security/#language-servers">
            Security and storage
          </Link>
          .
        </p>
        <h2 id="blame">Blame</h2>
        <p>
          <strong>Blame</strong> in the editor footer, or{" "}
          <code>Ctrl / ⌘ Shift L</code>, shows who last changed each line and
          when. Hover an annotation, or use the footer, for the commit’s
          message, author and date, with <strong>Open commit</strong>,{" "}
          <strong>File history</strong> and <strong>Copy hash</strong>. Lines
          edited since the last save show as <strong>Not saved</strong>, and new
          lines as <strong>Not committed yet</strong>.
        </p>
        <ProductFigure shot="blame" />
        <h2 id="file-history">File history</h2>
        <p>
          <strong>History</strong> in the editor footer,{" "}
          <strong>File History</strong> in the file tree’s menu and{" "}
          <strong>Show File History</strong> in the command palette list the
          commits that changed a file, following renames, a page at a time. Pick
          a commit to see its changes to the file, the file as it was then
          (read-only), or its full commit, or to copy its hash. File history and
          blame also work in remote projects.
        </p>
        <h2 id="terminal">The terminal</h2>
        <p>
          <code>Ctrl / ⌘ `</code> opens a terminal for the project, and{" "}
          <code>Ctrl / ⌘ J</code> shows or hides the terminal dock. It runs your
          shell on your computer.
        </p>
      </>
    ),
  },
  {
    slug: "komets",
    title: "Komets.",
    navTitle: "Komets",
    lead: "Experimental agents of your own that work across your projects, keep a memory and run habits on a schedule.",
    group: "Agents and automation",
    body: (
      <>
        <div className="doc-note">
          Komets are experimental. Their behaviour and settings may change
          between versions.
        </div>
        <h2 id="what">What a Komet is</h2>
        <p>
          A Komet has its own conversation, its own instructions and its own
          memory. Assign it projects and it can see every session, note and
          folder in them. It can start sessions in those projects, and it hears
          back when they finish.
        </p>
        <h2 id="create">Create one</h2>
        <p>
          Choose <strong>New Komet</strong> in the sidebar. In its settings, set
          its name, look, model and what it may do without asking.{" "}
          <strong>Soul</strong> describes who it is and how it works.{" "}
          <strong>Memory</strong> holds what it keeps between turns.
        </p>
        <p>
          Sessions a Komet starts appear in your project sidebar unless you hide
          them. <strong>Reset conversation</strong> clears its messages and
          keeps its soul, memory and habits. <code>Ctrl / ⌘ I</code> toggles the
          Komet of the current project.
        </p>
        <h2 id="habits">Habits</h2>
        <p>
          Habits are scheduled tasks you set up with a Komet: hourly, daily, on
          weekdays or weekly. Write what it should do on each run and when the
          result is worth telling you about.
        </p>
        <h2 id="avatar">Change its avatar</h2>
        <p>
          Open <strong>Change avatar</strong> from the Komet’s settings. Combine
          one of three bodies, four faces, four colours and four accessories.{" "}
          <strong>Export PNG</strong> saves the preview as a transparent 512 ×
          512 image. Image uploads are not supported.
        </p>
        <ProductFigure shot="kometAvatar" className="compact-shot" />
        <p>
          With a Kozmo account connected in <strong>Settings → General</strong>,{" "}
          <strong>Save to account</strong> shares a look with your other
          desktops and <strong>Apply account look</strong> brings it back into
          the preview. Each Komet keeps its own look for offline use. You can
          also design the account look in a browser with{" "}
          <Link href="/komets/">Komet Studio</Link>.
        </p>
        <h2 id="off">Turn them off</h2>
        <p>
          Hide Komets from the sidebar in <strong>Settings → Komets</strong>.
        </p>
      </>
    ),
  },
  {
    slug: "automations",
    title: "Automations.",
    navTitle: "Automations",
    lead: "Run a prompt on a schedule, or when new work appears in your inbox. Each run opens a real session.",
    group: "Agents and automation",
    body: (
      <>
        <h2 id="create">Create an automation</h2>
        <p>
          Open <strong>Automations</strong> in the sidebar. Start from scratch
          or from a template, such as a weekday bug hunt or a weekly
          vulnerability scan. Write the prompt, then choose the project, agent,
          model and permission mode the run should use.
        </p>
        <ProductFigure shot="automations" />
        <h2 id="triggers">Triggers</h2>
        <ul>
          <li>
            <strong>Time:</strong> hourly, daily, on weekdays or weekly.
          </li>
          <li>
            <strong>GitHub:</strong> a pull request, draft or issue is opened.
          </li>
          <li>
            <strong>GitLab:</strong> a merge request or issue is opened.
          </li>
          <li>
            <strong>Jira</strong> and <strong>Linear:</strong> an issue is
            created.
          </li>
          <li>
            <strong>Azure DevOps:</strong> a pull request or work item appears.
          </li>
        </ul>
        <p>
          Inbox triggers come from polling the connected service, not from
          webhooks. They fire when an item first appears after the initial
          snapshot.
        </p>
        <h2 id="workspace">Where a run happens</h2>
        <p>
          A run can use the project’s current checkout, a new worktree or an
          existing one. It can start a fresh session each time or reuse the same
          one. You can also start a run by hand.
        </p>
        <h2 id="when">When runs start</h2>
        <p>
          Automations run inside the desktop app, so runs start while Kozmo is
          open. Under <strong>Advanced</strong>, the missed-run grace sets how
          long Kozmo may catch up on a scheduled run it missed.
        </p>
      </>
    ),
  },
  {
    slug: "inbox",
    title: "Inbox integrations.",
    navTitle: "Inbox",
    lead: "Bring issues, pull requests and their checks from GitHub, GitLab, Jira, Linear and Azure DevOps into Kozmo.",
    group: "Agents and automation",
    body: (
      <>
        <h2 id="connect">Connect a service</h2>
        <p>
          Open <strong>Settings → Inbox</strong>. Tokens are stored in the app’s
          local data, and <strong>Disconnect</strong> deletes them.
        </p>
        <ul>
          <li>
            <strong>GitHub:</strong> pull requests, reviews and issues, read
            through the GitHub CLI. Install <code>gh</code> and run{" "}
            <code>gh auth login</code>.
          </li>
          <li>
            <strong>GitLab:</strong> GitLab.com or a self-managed instance, with
            a personal access token that has API access.
          </li>
          <li>
            <strong>Jira Cloud:</strong> your site, Atlassian email and an API
            token without scopes. Scoped tokens and Jira Data Center are not
            supported.
          </li>
          <li>
            <strong>Linear:</strong> issues assigned to you, from the teams you
            pick, with a personal API key.
          </li>
          <li>
            <strong>Azure DevOps:</strong> your organisation and a personal
            access token with Boards and Repos read and write.
          </li>
        </ul>
        <h2 id="work">Work from the inbox</h2>
        <p>
          Select a source to browse its items. Read descriptions and comments,
          post a comment, ask an agent about an item, or start work on it in a
          local project. The new session gets the item’s description and
          identifier.
        </p>
        <h2 id="checks">Pull request checks</h2>
        <p>
          A GitHub pull request shows its checks. When one fails, you can start
          a session to repair it with the failure as context, and follow its
          progress from the pull request.
        </p>
        <h2 id="notifications">Notifications</h2>
        <p>
          Choose which projects and services notify you in{" "}
          <strong>Settings → Inbox</strong>. Unchecked Jira projects and Linear
          teams are not fetched.
        </p>
      </>
    ),
  },
  {
    slug: "kozmo-cloud",
    title: "Kozmo Cloud and credits.",
    navTitle: "Kozmo Cloud",
    lead: "Optional paid models through a Kozmo account, in the same conversation, with the cost shown before you send.",
    group: "Accounts and machines",
    body: (
      <>
        <h2 id="what">What it is</h2>
        <p>
          Kozmo Cloud is an optional service. Your provider sign-ins keep
          working without it. With a Kozmo account, paid models appear in the
          model picker under <strong>Kozmo Cloud</strong>, and selecting one
          keeps you in the same conversation.
        </p>
        <h2 id="connect">Connect your account</h2>
        <p>
          Open <strong>Kozmo Cloud</strong> in the sidebar or{" "}
          <strong>Settings → General</strong> and choose{" "}
          <strong>Sign in with browser</strong>. Your browser opens a Kozmo page
          that asks you to sign in or{" "}
          <Link href="/register/">create an account</Link>, then to allow the
          desktop app. Kozmo stores the desktop’s credentials in your system
          keyring. Your password stays in the browser.
        </p>
        <h2 id="credits">Credits</h2>
        <p>
          Prices are in credits. A new account starts with zero credits. Credits
          are currently added with promo codes or by the service operator; Kozmo
          Cloud does not take card payments yet. The picker only lists models
          your balance can cover. Redeem a code in your{" "}
          <Link href="/account/wallet/">wallet</Link> and see the rates on{" "}
          <Link href="/pricing/">Model prices</Link> once signed in.
        </p>
        <h2 id="send">Before each send</h2>
        <p>
          Kozmo shows the estimated credits for the message and its
          conversation, and the time the quote expires. Nothing is charged until
          you confirm. Kozmo Cloud holds the estimate, then charges what the
          provider actually reports and returns the rest.
        </p>
        <p>
          Confirming sends the message and its conversation to Kozmo Cloud,
          which forwards it to OpenRouter. Kozmo Cloud keeps the reply for seven
          days so an interrupted send can be recovered from its receipt.
        </p>
        <h2 id="wallet">Wallet and receipts</h2>
        <p>
          The <strong>Kozmo Cloud</strong> view shows your wallet, its
          transactions and your receipts. On this website,{" "}
          <Link href="/account/">your account</Link> shows the same wallet and
          lists every browser and desktop app that is signed in, so you can
          revoke one. <Link href="/account/settings/">Settings</Link> exports or
          deletes your account.
        </p>
      </>
    ),
  },
  {
    slug: "usage",
    title: "Usage history.",
    navTitle: "Usage history",
    lead: "Tokens for each finished turn, and the cost or credits where the provider reported them, kept on this computer.",
    group: "Accounts and machines",
    body: (
      <>
        <h2 id="what">What it shows</h2>
        <p>
          <strong>Settings → Usage</strong> records each turn when it finishes:
          input, output and cache tokens, and a cost only where the provider
          stated one. It shows totals for today and the last 7 and 30 days, a
          chart of tokens per day, and breakdowns by provider, model and
          project. The context meter’s tooltip also shows the current
          conversation’s total.
        </p>
        <ProductFigure shot="usage" />
        <h2 id="cost">Cost and credits</h2>
        <ul>
          <li>
            Kozmo never prices tokens itself. A cost appears in dollars only
            when the agent reports one: Claude Code’s own estimate, or the price
            OpenCode and Pi report.
          </li>
          <li>
            <Link href="/docs/kozmo-cloud/">Kozmo Cloud</Link> turns show the
            credits charged, not dollars.
          </li>
          <li>
            Agents that report no figure, such as Cursor, show{" "}
            <strong>Not reported</strong>. Their turns are still counted.
          </li>
        </ul>
        <h2 id="export">Export and clear</h2>
        <p>
          <strong>Export CSV…</strong> saves the visible range, one row per
          turn. <strong>Clear history</strong> deletes every recorded turn on
          this computer and leaves your conversations as they are.
        </p>
        <h2 id="limits">What it does not include</h2>
        <p>
          The history is stored only on this computer and is never sent
          anywhere. It survives deleting a conversation. Recording starts with
          the version that added it, so older turns are not included. Sessions
          on a <Link href="/docs/remote-sessions/">remote machine</Link> are
          kept by that host and are not included.
        </p>
      </>
    ),
  },
  {
    slug: "remote-sessions",
    title: "Remote sessions over SSH.",
    navTitle: "Remote sessions",
    lead: "Experimental: run agent sessions on another Linux, macOS or Windows machine, and keep them running when the desktop closes.",
    group: "Accounts and machines",
    body: (
      <>
        <div className="doc-note">
          Remote sessions are experimental. Some features are not available in
          remote projects yet.
        </div>
        <h2 id="how">How it works</h2>
        <p>
          A small host runs on the other machine. It owns the agent processes
          and the session database there. Closing the desktop, closing a tab or
          losing the SSH tunnel does not stop a host session. A folder on that
          machine appears as a project marked with a globe.
        </p>
        <h2 id="connect">Add a machine</h2>
        <p>
          In <strong>Settings → Connections → Add machine</strong>, enter an SSH
          address such as <code>user@my-mac-mini</code> or an alias from your
          SSH config. Kozmo downloads the host package for that machine, checks
          it against a SHA-256 pin bundled with the desktop, installs a
          background service and pairs this desktop.
        </p>
        <ul>
          <li>
            SSH must already work. Kozmo uses your OpenSSH client, config, keys
            and agent.
          </li>
          <li>
            Hosts: Linux, macOS, or Windows 10/11 and Server 2019+, on x64 or
            arm64.
          </li>
          <li>
            Install and sign in to each agent on the host, under the account you
            connect with. Antigravity runs on macOS and Linux hosts only.
          </li>
          <li>
            A macOS host needs an active desktop login. A Windows host needs the
            user to stay signed in.
          </li>
        </ul>
        <h2 id="start">Start a session</h2>
        <p>
          Click <strong>+</strong> next to Projects, choose{" "}
          <strong>Open folder on a machine…</strong>, pick the machine and an
          existing checkout, then send a message. Explorer, the editor, Changes,
          the history graph, file history, blame, commits, pushes and pull
          requests work on the host’s files.
        </p>
        <h2 id="limits">Not available remotely</h2>
        <p>
          Remote projects have no terminal, <code>@</code> file mentions,{" "}
          <code>/operator</code>, or skills and slash commands other than{" "}
          <code>/plan</code> and <code>/compact</code>. Code navigation matches
          text instead of asking a language server, and the usage history leaves
          out remote sessions. Merge conflicts need an up-to-date host. Remote
          file edits are limited to text files up to 1 MiB. Generated commit
          messages and worktree deletion are not available yet. Source files
          stay on the host; Kozmo does not sync them.
        </p>
        <h2 id="remove">Remove a machine</h2>
        <p>
          <strong>Remove</strong> in Settings can forget the machine on this
          desktop only, or revoke this desktop’s access first. Neither option
          stops the host or deletes its sessions.
        </p>
      </>
    ),
  },
  {
    slug: "mobile",
    title: "The mobile companion.",
    navTitle: "Mobile companion",
    lead: "Pair an iOS or Android app with your desktop to follow sessions, send messages and start work from your phone.",
    group: "Accounts and machines",
    body: (
      <>
        <div className="doc-note">
          The phone app is not in an app store. Build it from source with your
          own Expo project.
        </div>
        <h2 id="what">What it does</h2>
        <p>
          The app shows your desktop’s real workspace: projects, Komets and
          recent sessions. Open a conversation to read its latest messages and
          live updates, send text, start a session or stop a turn. The changes
          view reads the project’s Git changes on demand. Agent approvals and
          questions still need the desktop.
        </p>
        <h2 id="pair">Pair your phone</h2>
        <p>
          On the desktop, open <strong>Settings → Connections</strong> and
          choose <strong>Pair phone</strong>. Scan the code with the app, then
          pick the projects and Komets to show. Pairing codes expire after 15
          minutes and work once. Revoke a phone from the same settings.
        </p>
        <h2 id="away">Away from home</h2>
        <p>
          The phone connects directly to the desktop, which must stay awake and
          running. To reach it from another network, let Kozmo open the router
          port automatically, use a VPN address, or forward UDP port{" "}
          <code>38416</code> yourself.
        </p>
        <h2 id="accounts">Switch accounts</h2>
        <p>
          Tap the model in the composer, then <strong>Account</strong>, to pick
          a Claude Code or Codex profile saved on your desktop.
        </p>
        <h2 id="build">Build the app</h2>
        <p>
          The app lives in the <code>mobile/</code> folder of the source
          repository. It needs a development build with its native connection
          module; Expo Go cannot load it.
        </p>
        <CodeBlock>
          <code>{"cd mobile\nnpm ci\nnpm run ios"}</code>
        </CodeBlock>
        <p>
          Use <code>npm run android</code> for Android. Both need Rust, and
          Xcode or Android Studio with the NDK.
        </p>
      </>
    ),
  },
  {
    slug: "build-from-source",
    title: "Build from source.",
    navTitle: "Build from source",
    lead: "Requirements and commands for running the desktop app from a checkout, and for building Linux and Windows packages.",
    group: "Reference",
    body: (
      <>
        <div className="doc-note">
          Source access is currently private and no installer is published.
          These steps are for people with access to the application repository.
        </div>
        <h2 id="requirements">Requirements</h2>
        <p>
          Node.js 20 or newer, npm, a current stable Rust toolchain and the
          Tauri prerequisites for your platform. Install and sign in to at least
          one <Link href="/docs/providers/">agent CLI</Link>.
        </p>
        <h2 id="run">Run locally</h2>
        <CodeBlock>
          <code>{"npm ci\nnpm run tauri dev"}</code>
        </CodeBlock>
        <h2 id="linux">Linux</h2>
        <p>
          On Debian and Ubuntu, install the standard Tauri prerequisites,
          including <code>libwebkit2gtk-4.1-dev</code>. The repository can
          install them and build <code>.deb</code> and AppImage packages:
        </p>
        <CodeBlock>
          <code>{"npm run setup:linux:deb\nnpm ci\nnpm run build:linux"}</code>
        </CodeBlock>
        <p>
          On Fedora or Enterprise Linux 10, use{" "}
          <code>npm run setup:linux:fedora</code> and{" "}
          <code>npm run build:fedora</code> to build an <code>.rpm</code>.
          Enterprise Linux 9 and older are not supported.
        </p>
        <p>
          If a Wayland session shows blank windows or protocol errors, start
          with the X11 fallback:
        </p>
        <CodeBlock>
          <code>{"GDK_BACKEND=x11 npm run tauri dev"}</code>
        </CodeBlock>
        <h2 id="windows">Windows</h2>
        <CodeBlock>
          <code>{"npm ci\nnpm run build:windows"}</code>
        </CodeBlock>
        <p>
          This builds an NSIS installer. It installs the WebView2 runtime when
          it is missing.
        </p>
        <h2 id="platforms">Platform status</h2>
        <p>
          Linux x86-64 is the tested platform. macOS and Windows are supported
          by the source but have not been validated on real machines. Automatic
          updates stay off until Kozmo publishes signed releases.
        </p>
        <h2 id="remote-host">Other parts</h2>
        <p>
          The <Link href="/docs/remote-sessions/">remote host</Link> and the{" "}
          <Link href="/docs/mobile/">mobile app</Link> build separately from the
          same repository.
        </p>
      </>
    ),
  },
  {
    slug: "security",
    title: "Security and storage.",
    navTitle: "Security and storage",
    lead: "What runs where, what Kozmo stores on your computer, and the limits to keep in mind during the beta.",
    group: "Reference",
    body: (
      <>
        <h2 id="agents">Agents act as you</h2>
        <p>
          Agent CLIs run with your user account’s permissions in the projects
          you open. Kozmo adds no sandbox of its own. The permission mode and
          the agent’s own settings decide what it does without asking. Review
          diffs before you commit, and prefer a worktree for risky tasks.
        </p>
        <h2 id="storage">What is stored where</h2>
        <ul>
          <li>
            Sessions, notes, settings and automations: the app’s data directory
            on your computer.
          </li>
          <li>
            Usage history: one row per finished turn, with its time, session,
            project folder, provider, model, token counts, and the cost or
            credits the provider reported. No message text. It is kept in the
            app’s database on this computer, stays when you delete a
            conversation, and is never sent anywhere.{" "}
            <strong>Clear history</strong> in{" "}
            <Link href="/docs/usage/">Settings → Usage</Link> deletes it.
          </li>
          <li>
            Kozmo account credentials and phone pairing keys: the system
            keyring.
          </li>
          <li>
            Inbox tokens for GitLab, Jira, Linear and Azure DevOps: the app’s
            local data. Disconnect deletes them.
          </li>
          <li>
            Agent sign-ins: each CLI’s own credential store. Named Claude Code
            and Codex profiles use separate stores.
          </li>
        </ul>
        <h2 id="language-servers">Language servers</h2>
        <p>
          Code navigation in the editor starts the language server installed for
          a file’s language, and that server may run the project’s own code,
          such as build scripts. Kozmo looks for servers only among the programs
          installed on your computer, never inside the project folder, so a
          project you merely open cannot choose the program Kozmo runs. Servers
          start on the first Go to Definition or Find References, not when a
          file opens. Turn them off in{" "}
          <strong>Settings → Chat → Language servers</strong>; navigation then
          matches text instead.
        </p>
        <h2 id="operator">App access for agents</h2>
        <p>
          An agent can drive Kozmo only in a thread where you started a message
          with <code>/operator</code>, and only during an active turn. Other
          threads receive no access.
        </p>
        <h2 id="remote">Remote hosts and phones</h2>
        <p>
          A remote host package is checked against a SHA-256 pin before it is
          installed. The desktop reaches the host through your SSH session and a
          device credential that you can revoke. Phones pair with a one-time
          code and connect over mutually authenticated TLS 1.3, with the
          desktop’s identity pinned. A paired phone has workspace access until
          you revoke it.
        </p>
        <h2 id="cloud">Kozmo Cloud</h2>
        <p>
          Cloud requests send the conversation to Kozmo Cloud and on to
          OpenRouter. See <Link href="/privacy/">Privacy</Link> for what the
          account stores.
        </p>
        <h2 id="beta">Beta limits</h2>
        <p>
          Releases are not signed yet, so automatic updates are off. The desktop
          and the Cloud service have had read-only source reviews, and some
          hardening items from them are still open. Treat Kozmo as beta
          software.
        </p>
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
            <span>{next ? `Next: ${next.navTitle}` : "Build from source"}</span>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </article>
      </div>
    </SiteShell>
  );
}
