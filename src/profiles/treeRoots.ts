/**
 * Hidden tree roots — how a live bMS names the parent of the top items of its trees
 *
 * A read-only probe of a live 26R1 bMS (26.1.161.0, 2026-10-07) found that no item of a tree
 * (logical groups, org units, folders) has parentId null: the top item of each tree points to a
 * hidden root node of its module, and `parent` holds that node's name in square brackets. Every
 * item carries `parent`, the name of its parent. The hidden node itself can't be fetched: by ID
 * and its children route answer 404 "not found or not visible".
 *
 * The bConnect specs agree: parentId is a non-nullable GUID, and LogicalGroup requires parent.
 * The mock's data has parentId null for top items and no `parent`; withHiddenTreeRoot() fills
 * both in, for every source (fixtures, generators) and for created or moved items.
 */

export interface HiddenRoot { id: string; name: string }

const ENVIRONMENT: HiddenRoot = { id: '299d0b30-d384-430c-875a-63c3ef73a150', name: '[environment]' };
const INVENTORY_ASSETS: HiddenRoot = { id: 'dc3233ba-487d-4ef9-969f-7cead5afd814', name: '[InventoryAssets]' };

/** The hidden root per tree, keyed by fixture/store name (values from the live bMS) */
export const HIDDEN_TREE_ROOTS: Readonly<Record<string, HiddenRoot>> = {
  logicalGroups: ENVIRONMENT,
  orgUnits: ENVIRONMENT,
  folders: ENVIRONMENT, // universal dynamic group folders
  jobFolders: { id: '8e5102e3-c2e1-47ba-ad76-295d3df9ef31', name: '[Jobs Module]' },
  osFolders: { id: '5f77955e-26a4-4a91-9b99-a4833a2e8cf6', name: '[Modul OS-Install]' },
  assetStockFolders: INVENTORY_ASSETS,
  assetTypeFolders: INVENTORY_ASSETS,
  bundleFolders: { id: 'e09ee6e7-3be1-44de-a28c-43e958378f72', name: '[Modul Deploy]' },
};

/**
 * The built-in root folder of each folder tree. A live bMS (26.2.147.11, 2026-12-08, bConnect-Mock#146)
 * shows exactly one top-level folder per folder tree, a child of the hidden module root, with every
 * other folder below it, and refuses to edit it: PATCH answers 400 "Root <kind> folder can not be
 * edited." (application/problem+json), an empty patch and a real change alike. Names as on the live
 * bMS; the bundle tree's root is the only one without brackets. The job folders' root keeps the ID of the mock's former top folder "Root"; the others
 * have IDs of the mock's own (the live IDs were not read).
 */
export interface TreeRootFolder { id: string; name: string; kind: string }
export const TREE_ROOT_FOLDERS: Readonly<Record<string, TreeRootFolder>> = {
  jobFolders: { id: 'a1000001-0001-0001-0001-000000000001', name: '[Job Management]', kind: 'job' },
  osFolders: { id: '4c469668-eeeb-4baf-a513-db413febda7f', name: '[operating systems]', kind: 'operating system' },
  bundleFolders: { id: 'c6542bc3-b91a-4703-8033-8a8541625554', name: 'Software bundles', kind: 'software bundle' },
  assetStockFolders: { id: '880f3b2d-e740-4f48-abd7-2e683c62c349', name: '[Asset Stock]', kind: 'asset stock' },
  assetTypeFolders: { id: 'a46f64db-fb13-45f9-9a64-e8c50092a13f', name: '[AssetTypes]', kind: 'asset type' },
};

/** The title of the bMS's 400 for an edit of a tree's root folder */
export function rootFolderEditTitle(folder: TreeRootFolder): string {
  return `Root ${folder.kind} folder can not be edited.`;
}

/** True for the ID of any hidden root: never served, by ID or as a parent */
export function isHiddenTreeRoot(id: string): boolean {
  const lower = id.toLowerCase();
  return Object.values(HIDDEN_TREE_ROOTS).some((root) => root.id === lower);
}

type Item = Record<string, unknown>;

const displayName = (item: Item | undefined): unknown => item?.['name'] ?? item?.['displayName'] ?? null;

/**
 * parentId and parent for an item of a tree: a missing, empty or null parentId becomes the tree's
 * root folder, or in a tree without one the hidden root; parent is the name of the parent item.
 * The root folder itself always hangs from the hidden root.
 */
export function treeParentFields(entityType: string, parentId: unknown, items: Item[], itemId?: unknown): { parentId: unknown; parent: unknown } | undefined {
  const root = HIDDEN_TREE_ROOTS[entityType];
  if (!root) { return undefined; }
  const folder = TREE_ROOT_FOLDERS[entityType];
  if (folder && typeof itemId === 'string' && itemId.toLowerCase() === folder.id) {
    return { parentId: root.id, parent: root.name };
  }
  if (parentId === null || parentId === undefined || parentId === '' || parentId === root.id) {
    return folder ? { parentId: folder.id, parent: folder.name } : { parentId: root.id, parent: root.name };
  }
  if (folder && typeof parentId === 'string' && parentId.toLowerCase() === folder.id) {
    return { parentId: folder.id, parent: folder.name };
  }
  return { parentId, parent: displayName(items.find((i) => i['id'] === parentId)) };
}

/**
 * The items of a tree with every parentId and parent filled in (other entity types unchanged).
 * A folder tree gets its root folder, first in the list (named as on a live bMS, if the source
 * already holds an item with its ID), and the source's top items move below it.
 */
export function withHiddenTreeRoot(entityType: string, items: Item[]): Item[] {
  if (!HIDDEN_TREE_ROOTS[entityType]) { return items; }
  const folder = TREE_ROOT_FOLDERS[entityType];
  let all = items;
  if (folder) {
    const own = items.find((i) => String(i['id']).toLowerCase() === folder.id);
    const rootItem: Item = { ...(own ?? { comment: null }), id: folder.id, name: folder.name };
    all = [rootItem, ...items.filter((i) => i !== own)];
  }
  return all.map((item) => ({ ...item, ...treeParentFields(entityType, item['parentId'], all, item['id']) }));
}
