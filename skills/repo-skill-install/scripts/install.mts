import { spawnSync } from 'node:child_process';
import { cpSync, lstatSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative } from 'node:path';
import { parseArgs } from 'node:util';

const usage = `Usage:
  node install.mts --repo <owner/repo> [--path <skill directory>] [--ref <ref>] [--target <worktree path>]

Omit --path to install all skills directly under the source repository's skills/
directory. An explicit path can select one skill or a directory of skills.
Omit --ref to use the source repository's default branch.`;

function git(cwd, args, allowedCodes = [0]) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (result.error) throw result.error;
  if (!allowedCodes.includes(result.status)) {
    throw new Error(result.stderr.trim() || `git ${args[0]} failed`);
  }
  return result.stdout;
}

function resolveSource({ repo, path, ref }) {
  const directory = path ?? 'skills';
  if (!repo || !/^[\w.-]+\/[\w.-]+$/.test(repo) ||
      repo.split('/').some(part => part === '.' || part === '..')) {
    throw new Error('Provide a GitHub repository as owner/repo.');
  }
  if (!directory || /[\\\x00-\x1f\x7f]/.test(directory) ||
      directory.split('/').some(part => !part || part === '.' || part === '..' || part.toLowerCase() === '.git')) {
    throw new Error('Provide a relative skill directory inside the source repository.');
  }
  return { repo, directory, singleAllowed: path !== undefined, ref: ref ?? 'HEAD' };
}

function ensureDirectory(path) {
  try {
    mkdirSync(path);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  if (!lstatSync(path).isDirectory()) {
    throw new Error(`Expected a real directory at ${path}`);
  }
}

function selectSkills(source, entries) {
  const skillFile = `${source.directory}/SKILL.md`;
  const prefix = `${source.directory}/`;
  const children = entries
    .map(({ path }) => path)
    .filter(path => path.startsWith(prefix) && /^[^/]+\/SKILL\.md$/.test(path.slice(prefix.length)))
    .map(dirname);
  const selected = source.singleAllowed && entries.some(({ path }) => path === skillFile)
    ? [source.directory]
    : children;
  if (!selected.length) {
    throw new Error(`No skill directories containing SKILL.md found under ${source.directory}.`);
  }

  for (const { metadata, path } of entries) {
    if (selected.some(directory => path.startsWith(`${directory}/`)) &&
        !/^100(?:644|755) blob /.test(metadata)) {
      throw new Error(`Unsupported link or file type: ${path}`);
    }
  }
  return selected;
}

function placeSkills(temporary, root, directories) {
  const skills = directories.map(directory => ({
    directory,
    destination: join(root, '.agents', 'skills', basename(directory)),
    link: join(root, '.claude', 'skills', basename(directory)),
  }));
  for (const { destination, link } of skills) {
    for (const path of [destination, link]) {
      if (lstatSync(path, { throwIfNoEntry: false })) {
        throw new Error(`Destination already exists: ${path}`);
      }
    }
  }

  for (const directory of ['.agents', '.claude']) {
    ensureDirectory(join(root, directory));
    ensureDirectory(join(root, directory, 'skills'));
  }

  const created = [];
  try {
    for (const { directory, destination, link } of skills) {
      mkdirSync(destination);
      created.push(destination);
      cpSync(join(temporary, directory), destination, { recursive: true });
      symlinkSync(relative(dirname(link), destination), link, 'dir');
      created.push(link);
    }
  } catch (error) {
    for (const path of created.reverse()) rmSync(path, { recursive: true, force: true });
    throw error;
  }
  return skills;
}

function install(source, root) {
  const temporary = mkdtempSync(join(tmpdir(), 'repo-skill-install-'));
  try {
    git(temporary, ['init', '--quiet']);
    git(temporary, ['fetch', '--depth=1', '--no-tags', '--',
      `https://github.com/${source.repo}.git`, source.ref]);
    const commit = git(temporary, ['rev-parse', 'FETCH_HEAD^{commit}']).trim();
    const entries = git(temporary, ['--literal-pathspecs', 'ls-tree', '-r', '-z', commit,
      '--', source.directory]).split('\0').filter(Boolean).map(entry => {
      const separator = entry.indexOf('\t');
      return { metadata: entry.slice(0, separator), path: entry.slice(separator + 1) };
    });
    const directories = selectSkills(source, entries);
    git(temporary, ['--literal-pathspecs', 'checkout', commit, '--', ...directories]);
    const skills = placeSkills(temporary, root, directories);

    const paths = [];
    const ignorePaths = [];
    for (const { directory, destination, link } of skills) {
      const skillPath = relative(root, destination);
      const linkPath = relative(root, link);
      paths.push(skillPath, linkPath);
      ignorePaths.push(`${skillPath}/SKILL.md`, linkPath);
      console.log(`Installed ${source.repo}/${directory} at ${commit} -> ${skillPath}`);
      console.log(`${linkPath} -> ${relative(dirname(link), destination)}`);
    }
    const ignored = git(root, ['check-ignore', '--', ...ignorePaths], [0, 1]);
    const status = git(root, ['status', '--short', '--', ...paths]);
    if (ignored) console.log(`Ignored by Git:\n${ignored.trimEnd()}`);
    if (status) console.log(`Git status:\n${status.trimEnd()}`);
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

try {
  const { values } = parseArgs({
    options: {
      repo: { type: 'string' },
      path: { type: 'string' },
      ref: { type: 'string' },
      target: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(usage);
  } else {
    const source = resolveSource(values);
    const root = git(values.target ?? process.cwd(), ['rev-parse', '--show-toplevel']).trimEnd();
    install(source, root);
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
