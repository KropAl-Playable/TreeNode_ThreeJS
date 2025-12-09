import * as THREE from 'three';
import TreeNode from './TreeNode';

type Link = {
  line: THREE.Line;
  from: TreeNode;
  to: TreeNode;
};

export class TreeRenderer {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  readonly raycaster: THREE.Raycaster;

  private nodeMeshes: Map<TreeNode, THREE.Mesh>;
  private meshToNode: Map<THREE.Object3D, TreeNode>;
  private labels: Map<TreeNode, THREE.Sprite>;
  private links: Link[];
  private dragOverrides: Map<TreeNode, THREE.Vector3>;
  private selection: TreeNode | null;
  private hover: TreeNode | null;
  private sphereGeometry: THREE.SphereGeometry;
  private baseMaterial: THREE.MeshStandardMaterial;
  private baseCameraPosition: THREE.Vector3;
  private panOffsetX: number;
  private panOffsetY: number;

  constructor(private canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1018);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    this.camera.position.set(0, 5, 22);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);

    this.raycaster = new THREE.Raycaster();
    this.nodeMeshes = new Map();
    this.meshToNode = new Map();
    this.labels = new Map();
    this.links = [];
    this.dragOverrides = new Map();
    this.selection = null;
    this.hover = null;

    this.sphereGeometry = new THREE.SphereGeometry(0.35, 28, 16);
    this.baseMaterial = new THREE.MeshStandardMaterial({
      color: 0x5ad1ff,
      roughness: 0.35,
      metalness: 0.15,
      emissive: 0x0
    });
    this.baseCameraPosition = this.camera.position.clone();
    this.panOffsetX = 0;
    this.panOffsetY = 0;

    this.setupLights();
    this.updateCamera();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    this.renderer.setAnimationLoop(() => this.tick());
  }

  start(): void {
    this.renderer.setAnimationLoop(() => this.tick());
  }

  renderTree(root: TreeNode): void {
    const liveNodes = new Set<TreeNode>();
    root.each((node) => liveNodes.add(node));

    liveNodes.forEach((node) => {
      if (!this.nodeMeshes.has(node)) {
        this.createNode(node);
      }
      this.updateLabel(node);
    });

    for (const [node, mesh] of Array.from(this.nodeMeshes.entries())) {
      if (!liveNodes.has(node)) {
        this.scene.remove(mesh);
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
        const label = this.labels.get(node);
        if (label) {
          this.scene.remove(label);
          label.material.dispose();
          this.labels.delete(node);
        }
        this.meshToNode.delete(mesh);
        this.nodeMeshes.delete(node);
      }
    }

    this.links.forEach((link) => {
      this.scene.remove(link.line);
      link.line.geometry.dispose();
      (link.line.material as THREE.Material).dispose();
    });
    this.links = [];

    const linkMaterial = new THREE.LineBasicMaterial({ color: 0x3e4a66, transparent: true, opacity: 0.7 });
    liveNodes.forEach((node) => {
      if (!node.parent) {
        return;
      }
      const fromMesh = this.nodeMeshes.get(node.parent);
      const toMesh = this.nodeMeshes.get(node);
      if (!fromMesh || !toMesh) {
        return;
      }
      const geometry = new THREE.BufferGeometry().setFromPoints([fromMesh.position, toMesh.position]);
      const line = new THREE.Line(geometry, linkMaterial.clone());
      this.scene.add(line);
      this.links.push({ line, from: node.parent, to: node });
    });
  }

  pickNode(ndcX: number, ndcY: number, ignore?: TreeNode | null): TreeNode | null {
    const pointer = new THREE.Vector2(ndcX, ndcY);
    this.raycaster.setFromCamera(pointer, this.camera);
    const meshes = Array.from(this.nodeMeshes.values());
    const intersects = this.raycaster.intersectObjects(meshes, false);
    for (const hit of intersects) {
      const node = this.meshToNode.get(hit.object);
      if (node && node !== ignore) {
        return node;
      }
    }
    return null;
  }

  setSelection(node: TreeNode | null): void {
    this.selection = node;
    this.refreshStates();
  }

  setHover(node: TreeNode | null): void {
    this.hover = node;
    this.refreshStates();
  }

  setDragPosition(node: TreeNode, position: THREE.Vector3 | null): void {
    if (!position) {
      this.dragOverrides.delete(node);
      return;
    }
    this.dragOverrides.set(node, position.clone());
  }

  pan(deltaX: number, deltaY = 0): void {
    this.panOffsetX += deltaX;
    this.panOffsetY += deltaY;
    this.updateCamera();
  }

  get canvasElement(): HTMLCanvasElement {
    return this.canvas;
  }

  private tick(): void {
    this.updateAnimations();
    this.renderer.render(this.scene, this.camera);
  }

  private updateAnimations(): void {
    const lerpFactor = 0.15;
    for (const [node, mesh] of this.nodeMeshes.entries()) {
      const dragPosition = this.dragOverrides.get(node);
      const target = dragPosition ?? node.__position;
      if (dragPosition) {
        mesh.position.copy(target);
      } else {
        mesh.position.lerp(target, lerpFactor);
      }

      const label = this.labels.get(node);
      if (label) {
        label.position.set(mesh.position.x, mesh.position.y + 0.9, mesh.position.z);
      }
    }

    this.links.forEach((link) => {
      const fromMesh = this.nodeMeshes.get(link.from);
      const toMesh = this.nodeMeshes.get(link.to);
      if (!fromMesh || !toMesh) {
        return;
      }
      const positions = new Float32Array([
        fromMesh.position.x,
        fromMesh.position.y,
        fromMesh.position.z,
        toMesh.position.x,
        toMesh.position.y,
        toMesh.position.z
      ]);
      link.line.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      link.line.geometry.computeBoundingSphere();
    });
  }

  private createNode(node: TreeNode): void {
    const material = this.baseMaterial.clone();
    const mesh = new THREE.Mesh(this.sphereGeometry, material);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.position.copy(node.__position);

    this.nodeMeshes.set(node, mesh);
    this.meshToNode.set(mesh, node);
    this.scene.add(mesh);

    const label = this.createLabel(node.label);
    this.labels.set(node, label);
    this.scene.add(label);
  }

  private createLabel(text: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to create canvas context for labels');
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '28px "Segoe UI", sans-serif';
    ctx.fillStyle = '#e6edf7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    ctx.strokeStyle = 'rgba(90, 209, 255, 0.35)';
    ctx.strokeRect(8, 16, canvas.width - 16, canvas.height - 32);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, depthTest: true });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(2.4, 0.6, 1);
    return sprite;
  }

  private updateLabel(node: TreeNode): void {
    const label = this.labels.get(node);
    if (!label) {
      return;
    }
    const currentMaterial = label.material as THREE.SpriteMaterial;
    const texture = currentMaterial.map as THREE.CanvasTexture;
    if (!(texture.image instanceof HTMLCanvasElement)) {
      return;
    }
    const ctx = texture.image.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.clearRect(0, 0, texture.image.width, texture.image.height);
    ctx.font = '28px "Segoe UI", sans-serif';
    ctx.fillStyle = '#e6edf7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.label, texture.image.width / 2, texture.image.height / 2);
    ctx.strokeStyle = 'rgba(90, 209, 255, 0.35)';
    ctx.strokeRect(8, 16, texture.image.width - 16, texture.image.height - 32);
    texture.needsUpdate = true;
  }

  private refreshStates(): void {
    const selectionColor = new THREE.Color(0xffd166);
    const hoverColor = new THREE.Color(0xffffff);
    for (const [node, mesh] of this.nodeMeshes.entries()) {
      const material = mesh.material as THREE.MeshStandardMaterial;
      material.color.copy(this.baseMaterial.color);
      material.emissive.setHex(0x000000);
      if (this.selection === node) {
        material.color.copy(selectionColor);
        material.emissive.setHex(0x1c1c32);
      } else if (this.hover === node) {
        material.color.lerp(hoverColor, 0.35);
      }
    }
  }

  private setupLights(): void {
    const ambient = new THREE.AmbientLight(0x7aa3c2, 0.5);
    const directional = new THREE.DirectionalLight(0xffffff, 0.85);
    directional.position.set(5, 10, 10);
    const rim = new THREE.DirectionalLight(0x5ad1ff, 0.4);
    rim.position.set(-6, -4, 8);

    this.scene.add(ambient);
    this.scene.add(directional);
    this.scene.add(rim);
  }

  private handleResize(): void {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private updateCamera(): void {
    this.camera.position.x = this.baseCameraPosition.x + this.panOffsetX;
    this.camera.position.y = this.baseCameraPosition.y + this.panOffsetY;
    this.camera.position.z = this.baseCameraPosition.z;
    this.camera.lookAt(new THREE.Vector3(this.panOffsetX, this.panOffsetY, 0));
  }
}

export default TreeRenderer;
