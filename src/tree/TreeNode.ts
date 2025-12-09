import { Vector3 } from 'three';

export class TreeNode {
  root: TreeNode | null;
  parent: TreeNode | null;
  prev: TreeNode | null;
  next: TreeNode | null;
  first: TreeNode | null;
  last: TreeNode | null;
  count: number;
  label: string;
  __position: Vector3;

  constructor(label: string) {
    this.root = this;
    this.parent = null;
    this.prev = null;
    this.next = null;
    this.first = null;
    this.last = null;
    this.count = 0;
    this.label = label;
    this.__position = new Vector3();
  }

  add(node: TreeNode): void {
    if (node === this || this.isDescendant(node)) {
      return;
    }

    if (node.parent) {
      node.parent.remove(node);
    }

    node.parent = this;
    node.root = this.root ?? this;
    node.prev = this.last;
    node.next = null;

    if (this.last) {
      this.last.next = node;
    } else {
      this.first = node;
    }

    this.last = node;
    this.count += 1;
    node.updateRoot(node.root);
  }

  remove(node: TreeNode): void {
    if (node.parent !== this) {
      return;
    }

    if (node.prev) {
      node.prev.next = node.next;
    } else {
      this.first = node.next;
    }

    if (node.next) {
      node.next.prev = node.prev;
    } else {
      this.last = node.prev;
    }

    node.prev = null;
    node.next = null;
    node.parent = null;
    node.root = node;
    this.count = Math.max(0, this.count - 1);
    node.updateRoot(node);
  }

  each(cb: (node: TreeNode) => void): void {
    cb(this);
    let child = this.first;
    while (child) {
      child.each(cb);
      child = child.next;
    }
  }

  updateRoot(root: TreeNode | null): void {
    this.root = root;
    let child = this.first;
    while (child) {
      child.updateRoot(root);
      child = child.next;
    }
  }

  private isDescendant(node: TreeNode): boolean {
    let cursor: TreeNode | null = this.parent;
    while (cursor) {
      if (cursor === node) {
        return true;
      }
      cursor = cursor.parent;
    }
    return false;
  }
}

export default TreeNode;
