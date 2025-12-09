# Three.js Linked-List Tree Visualizer

Interactive 3D tree built with Three.js and a custom `TreeNode` that uses linked pointers (no children arrays).

## Setup
- `npm install`
- `npm start` – dev server at http://localhost:8080
- `npm run build` – production bundle to `dist/`

## Controls
- Click a node to select; add/delete via the side panel.
- Drag a node onto another to reparent (siblings and repeated moves supported).
- Pan camera: Arrow keys or WASD; mouse wheel (vertical), Shift + wheel or horizontal wheel (horizontal).

## Implementation Notes
- `src/tree/TreeNode.ts` maintains `first/last/prev/next` for children; traversal uses `each` (pre-order) without arrays.
- `src/tree/TreeLayout.ts` centers nodes per depth to avoid drifting off-screen.
- `src/tree/TreeRenderer.ts` manages meshes/links/labels and smooth position lerp.
- `src/ui/InteractionManager.ts` handles picking, drag-drop, hover, and camera panning.
- `src/ui/NodeMenuUI.ts` shows selection info and live pre-order string.
- Entry point wiring lives in `src/index.ts`.

---

# Визуализатор дерева на Three.js (связный список)

Интерактивное 3D-дерево на Three.js с собственным `TreeNode`, использующим связные указатели (`first/last/prev/next`) без массивов детей.

## Установка
- `npm install`
- `npm start` – dev-сервер: http://localhost:8080
- `npm run build` – прод-сборка в `dist/`

## Управление
- Клик по узлу — выделение; добавление/удаление через боковую панель.
- Перетащите узел на другой для смены родителя (работает для братьев и повторно).
- Панорамирование камеры: стрелки или WASD; колесо мыши (вертикально), Shift + колесо или горизонтальное колесо (по X).

## Детали реализации
- `src/tree/TreeNode.ts` хранит детей через `first/last/prev/next`; обход `each` (pre-order) без массивов.
- `src/tree/TreeLayout.ts` центрирует узлы по уровням, чтобы они не уходили за экран.
- `src/tree/TreeRenderer.ts` отвечает за меши/связи/лейблы и плавную интерполяцию.
- `src/ui/InteractionManager.ts` обрабатывает выбор, drag&drop, hover и панорамирование камеры.
- `src/ui/NodeMenuUI.ts` показывает выбранный узел и строку обхода в реальном времени.
- Точка входа и связка компонентов — в `src/index.ts`.
