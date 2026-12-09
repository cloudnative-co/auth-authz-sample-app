import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  detectSupportEnvironment,
  inspectSupport,
  inspectWslRepositoryPlacement,
  isSupportedNodeVersion,
  MINIMUM_NODE_VERSION,
  nodeMajor,
  SUPPORTED_NODE_RANGE,
} from '../../course/runner/support.mjs';

const matrix = {
  profiles: [
    { id: 'macos-arm64-node24', os: 'macos', architecture: 'arm64', nodeMajor: 24, status: 'candidate' },
    { id: 'wsl2-x64-node24', os: 'wsl2-linux-filesystem', architecture: 'x64', nodeMajor: 24, status: 'candidate' },
    { id: 'windows-x64-node24', os: 'windows', architecture: 'x64', nodeMajor: 24, status: 'experimental' },
  ],
};

test('support detection distinguishes macOS, WSL2, and native Windows', async () => {
  assert.deepEqual(await detectSupportEnvironment({
    platform: 'darwin', architecture: 'arm64', nodeVersion: '24.24.0', wsl: false,
  }), { os: 'macos', architecture: 'arm64', nodeMajor: 24, nodeVersion: '24.24.0' });
  assert.equal((await detectSupportEnvironment({
    platform: 'linux', architecture: 'x64', nodeVersion: '24.24.0', wsl: true,
  })).os, 'wsl2-linux-filesystem');
  assert.equal((await detectSupportEnvironment({
    platform: 'win32', architecture: 'x64', nodeVersion: '24.24.0', wsl: false,
  })).os, 'windows');
  assert.equal(nodeMajor('24.24.0'), 24);
  assert.throws(() => nodeMajor('not-a-version'), /invalid Node/);
});

test('support inspection accepts only the Node 24 candidate profile', async () => {
  const supported = await inspectSupport({
    matrix,
    environment: { os: 'macos', architecture: 'arm64', nodeMajor: 24, nodeVersion: '24.24.0' },
  });
  assert.equal(supported.supported, true);
  assert.equal(supported.profile.id, 'macos-arm64-node24');
  assert.deepEqual(supported.diagnostics.map(({ status }) => status), ['pass', 'pass']);

  const wrongNode = await inspectSupport({
    matrix,
    environment: { os: 'macos', architecture: 'arm64', nodeMajor: 26, nodeVersion: '26.5.0' },
  });
  assert.equal(wrongNode.supported, false);
  assert.equal(wrongNode.reasonCode, 'PREREQUISITE_NODE_VERSION');
  assert.deepEqual(wrongNode.diagnostics.map(({ status }) => status), ['fail', 'pass']);

  const windows = await inspectSupport({
    matrix,
    environment: { os: 'windows', architecture: 'x64', nodeMajor: 24, nodeVersion: '24.24.0' },
  });
  assert.equal(windows.supported, false);
  assert.equal(windows.reasonCode, 'UNSUPPORTED_WINDOWS_PROCESS_CONTROL');
});

test('Node version gate requires the patched 24.x release (>=24.24.0 <25)', () => {
  assert.equal(MINIMUM_NODE_VERSION, '24.24.0');
  assert.equal(SUPPORTED_NODE_RANGE, '>=24.24.0 <25');
  for (const version of ['24.24.0', 'v24.24.0', '24.24.1', '24.25.0', '24.100.0']) {
    assert.equal(isSupportedNodeVersion(version), true, version);
  }
  for (const version of [
    '24.14.0', '24.22.3', '24.23.0', '24.23.9', '24.9.99', '24.24.0-rc.1',
    '23.99.0', '25.0.0', '26.5.0', '24', '24.24', 'not-a-version', '', undefined,
  ]) {
    assert.equal(isSupportedNodeVersion(version), false, String(version));
  }
});

test('runtime Node range matches every engines field and the course manifest', async () => {
  const { readFile } = await import('node:fs/promises');
  const readJson = async (path) => JSON.parse(await readFile(new URL(`../../${path}`, import.meta.url), 'utf8'));
  for (const path of ['package.json', 'docker/kerberos/app/package.json', 'docker/samba-ad/app/package.json']) {
    assert.equal((await readJson(path)).engines.node, SUPPORTED_NODE_RANGE, path);
  }
  for (const path of ['package-lock.json', 'docker/kerberos/app/package-lock.json', 'docker/samba-ad/app/package-lock.json']) {
    assert.equal((await readJson(path)).packages[''].engines.node, SUPPORTED_NODE_RANGE, path);
  }
  assert.equal((await readJson('curriculum/manifest.json')).runtime.node.versionRange, SUPPORTED_NODE_RANGE);
});

test('support inspection rejects an unpatched Node 24 release', async () => {
  for (const nodeVersion of ['24.14.0', '24.23.0']) {
    const result = await inspectSupport({
      matrix,
      environment: { os: 'macos', architecture: 'arm64', nodeMajor: 24, nodeVersion },
    });
    assert.equal(result.supported, false, nodeVersion);
    assert.equal(result.reasonCode, 'PREREQUISITE_NODE_VERSION');
    const node = result.diagnostics.find(({ id }) => id === 'node.version');
    assert.equal(node.status, 'fail');
    assert.equal(node.actual, `v${nodeVersion}`);
    assert.equal(node.expected, '>=24.24.0 <25');
  }
  const patched = await inspectSupport({
    matrix,
    environment: { os: 'macos', architecture: 'arm64', nodeMajor: 24, nodeVersion: '24.24.0' },
  });
  assert.equal(patched.supported, true);
  assert.equal(patched.diagnostics.find(({ id }) => id === 'node.version').status, 'pass');
});

test('WSL candidate requires the repository on the Linux filesystem', () => {
  const environment = { os: 'wsl2-linux-filesystem' };
  const windowsMount = inspectWslRepositoryPlacement({ environment, repositoryRealpath: '/mnt/c/src/course' });
  assert.equal(windowsMount.supported, false);
  assert.equal(windowsMount.reasonCode, 'UNSUPPORTED_WSL_WINDOWS_FILESYSTEM');
  const linuxHome = inspectWslRepositoryPlacement({ environment, repositoryRealpath: '/home/learner/src/course' });
  assert.equal(linuxHome.supported, true);
  assert.equal(linuxHome.reasonCode, null);
  assert.equal(inspectWslRepositoryPlacement({
    environment: { os: 'linux' },
    repositoryRealpath: '/mnt/c/src/course',
  }), null);
});
