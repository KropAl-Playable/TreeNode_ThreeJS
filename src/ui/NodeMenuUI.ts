import TreeNode from '../tree/TreeNode';

type MenuCallbacks = {
  onAdd: (label: string) => void;
  onDelete: () => void;
};

export class NodeMenuUI {
  private selected: TreeNode | null = null;
  private container: HTMLElement;
  private nameEl: HTMLElement;
  private traversalEl: HTMLElement;
  private inputEl: HTMLInputElement;
  private addBtn: HTMLButtonElement;
  private deleteBtn: HTMLButtonElement;
  private counter = 1;

  constructor(container: HTMLElement, callbacks: MenuCallbacks) {
    this.container = container;
    this.container.innerHTML = `
      <h2>Node Inspector</h2>
      <div class="badge">Click to select</div>
      <label>Selected node</label>
      <div id="selected-name">None</div>
      <label>Pre-order</label>
      <div id="traversal" class="hint"></div>
      <label>Child label</label>
      <input id="child-label" type="text" placeholder="New node name" />
      <div class="row">
        <button id="add-child">Add child</button>
        <button id="delete-node" class="secondary">Delete</button>
      </div>
      <div class="hint">
        Drag a node onto another to reparent.<br />
        Root cannot be deleted.<br />
        Pan view with Arrow/WASD or mouse wheel (Shift = horizontal).
      </div>
    `;

    this.nameEl = this.container.querySelector('#selected-name') as HTMLElement;
    this.traversalEl = this.container.querySelector('#traversal') as HTMLElement;
    this.inputEl = this.container.querySelector('#child-label') as HTMLInputElement;
    this.addBtn = this.container.querySelector('#add-child') as HTMLButtonElement;
    this.deleteBtn = this.container.querySelector('#delete-node') as HTMLButtonElement;

    this.addBtn.addEventListener('click', () => {
      const label = this.inputEl.value.trim() || `Node ${this.counter++}`;
      callbacks.onAdd(label);
      this.inputEl.value = '';
    });

    this.deleteBtn.addEventListener('click', () => {
      callbacks.onDelete();
    });
  }

  setSelected(node: TreeNode | null): void {
    this.selected = node;
    this.nameEl.textContent = node ? node.label : 'None';
    this.deleteBtn.disabled = !node || !node.parent;
  }

  setTraversal(text: string): void {
    this.traversalEl.textContent = text;
  }
}

export default NodeMenuUI;
