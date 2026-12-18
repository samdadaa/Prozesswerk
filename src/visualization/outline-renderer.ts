import type { ProcessDefinition } from '../core/types/index.ts';
import type { WorkflowView } from '../workflows/types.ts';
import type { RendererHandle, RendererOptions, WorkflowRenderer } from './types.ts';

/**
 * TECHNISCHER Platzhalter-Renderer (PW-003): zeigt Knoten als ungestylte, semantische Liste,
 * damit der Datenfluss Engine -> Renderer prüfbar ist. KEINE finale Visualisierung.
 * Phase 2 (PW-010) ersetzt ihn durch den echten Workflow-Renderer über dieselbe Schnittstelle.
 */
export function createOutlineRenderer(): WorkflowRenderer {
  return {
    id: 'outline-placeholder',
    mount(container: HTMLElement, definition: ProcessDefinition, options: RendererOptions): RendererHandle {
      const list = document.createElement('ol');
      list.setAttribute('aria-label', definition.title);
      const items = new Map<string, HTMLLIElement>();
      for (const node of definition.nodes) {
        const li = document.createElement('li');
        li.dataset.nodeId = node.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = `${node.title} (${node.type})`;
        btn.addEventListener('click', () => options.callbacks.onNodeActivate?.(node.id));
        li.append(btn);
        list.append(li);
        items.set(node.id, li);
      }
      container.replaceChildren(list);
      return {
        update(view: WorkflowView) {
          for (const [id, li] of items) {
            if (id === view.currentNode.id) li.setAttribute('aria-current', 'step');
            else li.removeAttribute('aria-current');
            li.dataset.visited = String(view.pathNodeIds.includes(id));
          }
        },
        resize() {},
        setReducedMotion() {},
        destroy() {
          container.replaceChildren();
        },
      };
    },
  };
}
