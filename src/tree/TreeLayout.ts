import { Vector3 } from 'three';
import TreeNode from './TreeNode';

export class TreeLayout {
  private xSpacing = 2.4;
  private ySpacing = 2.4;

  computeLayout(root: TreeNode): void {
    const perDepthCount = new Map<number, number>();
    const perDepthIndex = new Map<number, number>();

    const count = (node: TreeNode, depth: number): void => {
      perDepthCount.set(depth, (perDepthCount.get(depth) ?? 0) + 1);
      let child = node.first;
      while (child) {
        count(child, depth + 1);
        child = child.next;
      }
    };

    const place = (node: TreeNode, depth: number): void => {
      const currentIndex = perDepthIndex.get(depth) ?? 0;
      const total = perDepthCount.get(depth) ?? 1;
      const centeredX = (currentIndex - (total - 1) / 2) * this.xSpacing;
      node.__position.copy(new Vector3(centeredX, -this.ySpacing * depth, 0));
      perDepthIndex.set(depth, currentIndex + 1);

      let child = node.first;
      while (child) {
        place(child, depth + 1);
        child = child.next;
      }
    };

    count(root, 0);
    place(root, 0);
  }
}

export default TreeLayout;
