import * as THREE from 'three';
import TreeLayout from '../tree/TreeLayout';
import TreeNode from '../tree/TreeNode';
import TreeRenderer from '../tree/TreeRenderer';

type InteractionCallbacks = {
  onSelect: (node: TreeNode | null) => void;
  onChange: () => void;
  onHover?: (node: TreeNode | null) => void;
};

export class InteractionManager {
  private raycaster: THREE.Raycaster;
  private dragPlane: THREE.Plane;
  private dragging: TreeNode | null;
  private hover: TreeNode | null;
  private dropCandidate: TreeNode | null;
  private pointerDown = false;

  constructor(
    private renderer: TreeRenderer,
    private layout: TreeLayout,
    private root: TreeNode,
    private callbacks: InteractionCallbacks
  ) {
    this.raycaster = new THREE.Raycaster();
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.dragging = null;
    this.hover = null;
    this.dropCandidate = null;

    this.bindEvents();
  }

  private bindEvents(): void {
    const canvas = this.renderer.canvasElement;
    canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    canvas.addEventListener('pointermove', (event) => this.onPointerMove(event));
    canvas.addEventListener('pointerup', (event) => this.onPointerUp(event));
    canvas.addEventListener('pointerleave', (event) => this.onPointerUp(event));
    canvas.addEventListener(
      'wheel',
      (event) => {
        // Shift+wheel or horizontal scrolling pans the camera along X.
        const horizontal = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
        const dx = horizontal ? (event.deltaX || event.deltaY) * 0.01 : 0;
        const dy = !horizontal ? -event.deltaY * 0.01 : 0;
        this.renderer.pan(dx, dy);
        event.preventDefault();
      },
      { passive: false }
    );
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
  }

  private onPointerDown(event: PointerEvent): void {
    this.pointerDown = true;
    const { x, y } = this.normalizePointer(event);
    const hit = this.renderer.pickNode(x, y);
    if (hit) {
      this.dragging = hit;
      this.callbacks.onSelect(hit);
      (event.target as HTMLElement).setPointerCapture(event.pointerId);
    } else {
      this.callbacks.onSelect(null);
    }
  }

  private onPointerMove(event: PointerEvent): void {
    const { x, y } = this.normalizePointer(event);
    const hoverNode = this.renderer.pickNode(x, y, this.dragging);
    this.hover = hoverNode;
    if (this.callbacks.onHover) {
      this.callbacks.onHover(hoverNode);
    }

    if (!this.pointerDown || !this.dragging) {
      return;
    }

    const worldPoint = this.rayToPlane(x, y);
    if (worldPoint) {
      this.renderer.setDragPosition(this.dragging, worldPoint);
    }

    const dropTarget = hoverNode && hoverNode !== this.dragging && !this.isDescendant(hoverNode, this.dragging)
      ? hoverNode
      : null;
    this.dropCandidate = dropTarget;
  }

  private onPointerUp(event: PointerEvent): void {
    this.pointerDown = false;
    if (this.dragging) {
      if (this.dropCandidate) {
        this.dropCandidate.add(this.dragging);
        this.layout.computeLayout(this.root);
        this.renderer.renderTree(this.root);
        this.callbacks.onChange();
        this.callbacks.onSelect(this.dragging);
      }
      this.renderer.setDragPosition(this.dragging, null);
    }
    this.dragging = null;
    this.dropCandidate = null;
    if (this.callbacks.onHover) {
      this.callbacks.onHover(null);
    }
    const element = event.target as HTMLElement;
    if (element.hasPointerCapture(event.pointerId)) {
      element.releasePointerCapture(event.pointerId);
    }
  }

  private normalizePointer(event: PointerEvent): { x: number; y: number } {
    const rect = this.renderer.canvasElement.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    return { x, y };
  }

  private rayToPlane(x: number, y: number): THREE.Vector3 | null {
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.renderer.camera);
    const target = new THREE.Vector3();
    const hit = this.raycaster.ray.intersectPlane(this.dragPlane, target);
    return hit ? target.clone() : null;
  }

  private onKeyDown(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    if (key === 'arrowleft' || key === 'a') {
      this.renderer.pan(-0.8, 0);
    }
    if (key === 'arrowright' || key === 'd') {
      this.renderer.pan(0.8, 0);
    }
    if (key === 'arrowup' || key === 'w') {
      this.renderer.pan(0, 0.8);
    }
    if (key === 'arrowdown' || key === 's') {
      this.renderer.pan(0, -0.8);
    }
  }

  private isDescendant(potentialParent: TreeNode, node: TreeNode): boolean {
    let cursor: TreeNode | null = potentialParent;
    while (cursor) {
      if (cursor === node) {
        return true;
      }
      cursor = cursor.parent;
    }
    return false;
  }
}

export default InteractionManager;
