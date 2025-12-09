import TreeLayout from './tree/TreeLayout';
import TreeNode from './tree/TreeNode';
import TreeRenderer from './tree/TreeRenderer';
import InteractionManager from './ui/InteractionManager';
import NodeMenuUI from './ui/NodeMenuUI';

const canvas = document.getElementById('tree-canvas') as HTMLCanvasElement | null;
const menuContainer = document.getElementById('node-menu') as HTMLElement | null;

if (!canvas || !menuContainer) {
  throw new Error('Root elements for canvas or menu are missing');
}

const renderer = new TreeRenderer(canvas);
const layout = new TreeLayout();

const root = new TreeNode('Root');
const branchA = new TreeNode('Branch A');
const branchB = new TreeNode('Branch B');
const leafA1 = new TreeNode('Leaf A1');
const leafA2 = new TreeNode('Leaf A2');

branchA.add(leafA1);
branchA.add(leafA2);
root.add(branchA);
root.add(branchB);

layout.computeLayout(root);
renderer.renderTree(root);
renderer.setSelection(root);

let selected: TreeNode | null = root;

const recompute = (): void => {
  layout.computeLayout(root);
  renderer.renderTree(root);
  updateTraversal();
};

const applySelection = (node: TreeNode | null): void => {
  selected = node ?? root;
  renderer.setSelection(selected);
  menu.setSelected(selected);
};

const updateTraversal = (): void => {
  let order = '';
  root.each((node) => {
    order = order ? `${order} → ${node.label}` : node.label;
  });
  menu.setTraversal(order);
};

const menu = new NodeMenuUI(menuContainer, {
  onAdd: (label) => {
    const parent = selected ?? root;
    const node = new TreeNode(label);
    parent.add(node);
    recompute();
  },
  onDelete: () => {
    if (selected && selected.parent) {
      const fallback = selected.parent;
      selected.parent.remove(selected);
      recompute();
      applySelection(fallback);
    }
  }
});

applySelection(root);
updateTraversal();

new InteractionManager(renderer, layout, root, {
  onSelect: (node) => applySelection(node),
  onChange: () => recompute(),
  onHover: (node) => renderer.setHover(node)
});

renderer.start();
