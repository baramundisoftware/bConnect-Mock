/**
 * Trees as on a live bMS (26R1 probe, 2026-10-07): the top items of logical groups, org units and
 * folders point to a hidden root node of their module, every item names its parent, and the
 * hidden node itself answers 404, by ID and for its children. Each folder tree has exactly one
 * visible top folder, its built-in root folder, which a PATCH can't edit (400); a PATCH on the top
 * logical group answers 500 (live bMS 26.2.147.11, 2026-12-08, #146).
 */

import { describe, it, expect, beforeAll, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { ProfileMode, BmsVersion } from '../../src/profiles/ProfileManager';
import { withHiddenTreeRoot, TREE_ROOT_FOLDERS, type TreeRootFolder } from '../../src/profiles/treeRoots';
import type { Express } from 'express';

const TREES: Array<[string, string, string, string]> = [
  // list route, children route segment, hidden root ID, hidden root name
  ['/bconnect/endpoints/v2.0/LogicalGroups', 'LogicalGroups', '299d0b30-d384-430c-875a-63c3ef73a150', '[environment]'],
  ['/bconnect/activedirectory/v2.0/OrgUnits', 'OrgUnits', '299d0b30-d384-430c-875a-63c3ef73a150', '[environment]'],
  ['/bconnect/universaldynamicgroups/v2.0/UniversalDynamicGroupsFolder', 'Folders', '299d0b30-d384-430c-875a-63c3ef73a150', '[environment]'],
  ['/bconnect/jobs/v2.0/Folders', 'Folders', '8e5102e3-c2e1-47ba-ad76-295d3df9ef31', '[Jobs Module]'],
  ['/bconnect/operatingsystems/v2.0/Folders', 'Folders', '5f77955e-26a4-4a91-9b99-a4833a2e8cf6', '[Modul OS-Install]'],
  ['/bconnect/assets/v2.0/AssetStock/Folders', 'Folders', 'dc3233ba-487d-4ef9-969f-7cead5afd814', '[InventoryAssets]'],
  ['/bconnect/assets/v2.0/AssetTypes/Folders', 'Folders', 'dc3233ba-487d-4ef9-969f-7cead5afd814', '[InventoryAssets]'],
  ['/bconnect/software/v2.0/Bundle/Folders', 'Folders', 'e09ee6e7-3be1-44de-a28c-43e958378f72', '[Modul Deploy]'],
];

function strictApp(mode: ProfileMode): Express {
  const previous = process.env.BCONNECT_MODULE_ROUTING;
  process.env.BCONNECT_MODULE_ROUTING = 'strict';
  try { return createApp(mode, BmsVersion.BMS_26R1); } finally {
    if (previous === undefined) { delete process.env.BCONNECT_MODULE_ROUTING; } else { process.env.BCONNECT_MODULE_ROUTING = previous; }
  }
}

beforeAll(() => { vi.spyOn(console, 'info').mockImplementation(() => {}); });

describe('withHiddenTreeRoot', () => {
  it('points top items to the hidden root and names every parent', () => {
    expect(withHiddenTreeRoot('logicalGroups', [
      { id: 'a', name: 'Top', parentId: null },
      { id: 'b', name: 'Child', parentId: 'a' },
    ])).toEqual([
      { id: 'a', name: 'Top', parentId: '299d0b30-d384-430c-875a-63c3ef73a150', parent: '[environment]' },
      { id: 'b', name: 'Child', parentId: 'a', parent: 'Top' },
    ]);
  });

  it('gives a folder tree its root folder, below the hidden root, and moves the top items below it', () => {
    const root = (TREE_ROOT_FOLDERS['osFolders'] as TreeRootFolder);
    expect(withHiddenTreeRoot('osFolders', [
      { id: 'a', name: 'Top', comment: 'c', parentId: null },
      { id: 'b', name: 'Child', comment: null, parentId: 'a' },
    ])).toEqual([
      { id: root.id, name: '[operating systems]', comment: null, parentId: '5f77955e-26a4-4a91-9b99-a4833a2e8cf6', parent: '[Modul OS-Install]' },
      { id: 'a', name: 'Top', comment: 'c', parentId: root.id, parent: '[operating systems]' },
      { id: 'b', name: 'Child', comment: null, parentId: 'a', parent: 'Top' },
    ]);
  });

  it('renames an item that already has the root folder\'s ID (the job folders\' former "Root")', () => {
    const root = (TREE_ROOT_FOLDERS['jobFolders'] as TreeRootFolder);
    const items = withHiddenTreeRoot('jobFolders', [{ id: 'x', name: 'Sub', parentId: root.id }, { id: root.id, name: 'Root', comment: 'kept', parentId: null }]);
    expect(items).toEqual([
      { id: root.id, name: '[Job Management]', comment: 'kept', parentId: '8e5102e3-c2e1-47ba-ad76-295d3df9ef31', parent: '[Jobs Module]' },
      { id: 'x', name: 'Sub', parentId: root.id, parent: '[Job Management]' },
    ]);
  });

  it('leaves other entity types alone', () => {
    const items = [{ id: 'a', parentId: null }];
    expect(withHiddenTreeRoot('bundles', items)).toBe(items);
  });
});

describe.each([ProfileMode.STANDARD_READONLY, ProfileMode.LARGESCALE_READONLY])('trees (%s, strict)', (mode) => {
  let app: Express;
  beforeAll(() => { app = strictApp(mode); });

  it.each(TREES)('%s: no null parent; top items point to the hidden root', async (list, children, rootId, rootName) => {
    const res = await request(app).get(`${list}?PageSize=1000`);
    expect(res.status).toBe(200);
    const items = res.body.data as Array<{ id: string; name: string; parentId: string; parent?: string }>;
    expect(items.length).toBeGreaterThan(0);
    const ids = new Set(items.map((i) => i.id));
    for (const item of items) { expect(item.parentId).toEqual(expect.any(String)); }
    const top = items.filter((i) => !ids.has(i.parentId));
    expect(top.length).toBeGreaterThan(0);
    const folder = Object.values(TREE_ROOT_FOLDERS).find((f) => f.id === top[0]?.id);
    if (list.endsWith('/Folders') && !list.includes('universaldynamicgroups')) {
      // A folder tree: exactly one top folder, the built-in root folder
      expect(top).toHaveLength(1);
      expect(top[0]?.name).toBe(folder?.name);
    }
    for (const item of top) {
      expect(item.parentId).toBe(rootId);
      if ('parent' in item) { expect(item.parent).toBe(rootName); }
    }
    await request(app).get(`${list}/${rootId}`).expect(404);
    await request(app).get(`${list}/${rootId}/${children}`).expect(404);
  });
});

describe('created and moved tree items (standard-readwrite)', () => {
  let app: Express;
  beforeAll(() => { app = createApp(ProfileMode.STANDARD_READWRITE, BmsVersion.BMS_26R1); });

  it('a new top item gets the hidden root; a child names its parent; a move renames the parent', async () => {
    const top = await request(app).post('/v2.0/LogicalGroups').send({ name: 'Top', parentId: null }).expect(201);
    expect(top.body).toMatchObject({ parentId: '299d0b30-d384-430c-875a-63c3ef73a150', parent: '[environment]' });
    const child = await request(app).post('/v2.0/LogicalGroups').send({ name: 'Child', parentId: top.body.id }).expect(201);
    expect(child.body.parent).toBe('Top');
    // A folder created without a parent goes below the tree's root folder
    const jobRoot = (TREE_ROOT_FOLDERS['jobFolders'] as TreeRootFolder);
    const folder = await request(app).post('/v2.0/Folders').send({ name: 'Jobs top' }).expect(201);
    expect(folder.body).toMatchObject({ parentId: jobRoot.id, parent: '[Job Management]' });
    const sub = await request(app).post('/v2.0/Folders').send({ name: 'Sub', parentId: folder.body.id }).expect(201);
    expect(sub.body.parent).toBe('Jobs top');
    const moved = await request(app).patch(`/v2.0/Folders/${sub.body.id as string}`).set('Content-Type', 'application/json-patch+json')
      .send([{ op: 'replace', path: '/parentId', value: null }]).expect(200);
    expect(moved.body).toMatchObject({ parentId: jobRoot.id, parent: '[Job Management]' });
  });
});

describe('edits of the tops of the trees (standard-readwrite, 26R2, strict)', () => {
  let app: Express;
  beforeAll(() => {
    const previous = process.env.BCONNECT_MODULE_ROUTING;
    process.env.BCONNECT_MODULE_ROUTING = 'strict';
    try { app = createApp(ProfileMode.STANDARD_READWRITE, BmsVersion.BMS_26R2); } finally {
      if (previous === undefined) { delete process.env.BCONNECT_MODULE_ROUTING; } else { process.env.BCONNECT_MODULE_ROUTING = previous; }
    }
  });
  const patchOps = (url: string, ops: unknown[]): request.Test =>
    request(app).patch(url).set('Content-Type', 'application/json-patch+json').send(ops);

  it.each([
    ['/bconnect/jobs/v2.0/Folders', 'jobFolders', 'Root job folder can not be edited.'],
    ['/bconnect/operatingsystems/v2.0/Folders', 'osFolders', 'Root operating system folder can not be edited.'],
    ['/bconnect/software/v2.0/Bundle/Folders', 'bundleFolders', 'Root software bundle folder can not be edited.'],
    ['/bconnect/assets/v2.0/AssetStock/Folders', 'assetStockFolders', 'Root asset stock folder can not be edited.'],
    ['/bconnect/assets/v2.0/AssetTypes/Folders', 'assetTypeFolders', 'Root asset type folder can not be edited.'],
  ])('%s: PATCH on the root folder answers 400 "%s"; a child accepts it', async (list, tree, title) => {
    const root = (TREE_ROOT_FOLDERS[tree] as TreeRootFolder);
    for (const ops of [[], [{ op: 'replace', path: '/name', value: root.name }]]) {
      const res = await patchOps(`${list}/${root.id}`, ops);
      expect(res.status).toBe(400);
      expect(res.headers['content-type']).toMatch(/^application\/problem\+json/);
      expect(res.body).toMatchObject({ type: 'https://httpstatuses.io/400', title, status: 400 });
    }
    expect((await request(app).get(`${list}/${root.id}`)).body.name).toBe(root.name);
    const items = (await request(app).get(`${list}?PageSize=1000`)).body.data as Array<{ id: string }>;
    const child = items.find((i) => i.id !== root.id);
    if (child) { await patchOps(`${list}/${child.id}`, []).expect(200); }
  });

  it('the content-type check comes first: a root-folder PATCH as application/json is 415, not 400', async () => {
    const root = TREE_ROOT_FOLDERS['jobFolders'] as TreeRootFolder;
    await request(app).patch(`/bconnect/jobs/v2.0/Folders/${root.id}`).set('Content-Type', 'application/json').send([]).expect(415);
  });

  it('PATCH on the top logical group answers 500; on a child group 200', async () => {
    const list = '/bconnect/endpoints/v2.0/LogicalGroups';
    const items = (await request(app).get(`${list}?PageSize=1000`)).body.data as Array<{ id: string; parentId: string }>;
    const top = items.find((g) => g.parentId === '299d0b30-d384-430c-875a-63c3ef73a150') as { id: string };
    const res = await patchOps(`${list}/${top.id}`, []);
    expect(res.status).toBe(500);
    expect(res.body).toMatchObject({ type: 'https://httpstatuses.io/500', title: 'Internal Server Error', status: 500 });
    const child = items.find((g) => g.parentId === top.id) as { id: string };
    await patchOps(`${list}/${child.id}`, []).expect(200);
  });

});
