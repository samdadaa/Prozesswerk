import type { AnimationController } from './types.ts';
import { illustration } from '../visualization/objects.ts';
import type { Cargo } from '../visualization/story.ts';

export function flow(packet: HTMLElement, routes: Map<string, SVGPathElement>, board: HTMLElement,
  transfers: Map<string,Cargo>): AnimationController {
  let running: Animation[] = [];
  let reduced = false;
  let speed = 1;
  let revision = -1;
  function cancel() {
    for (const animation of running) animation.cancel();
    running = [];
    packet.hidden = true;
  }
  function play(target: Element, frames: Keyframe[], reverse = false) {
    const animation = target.animate(frames, {
      duration: 1750, direction: reverse ? 'reverse' : 'normal', easing: 'ease-in-out',
    });
    running.push(animation);
    animation.playbackRate = speed;
    return animation.finished.catch(()=>undefined);
  }

  return {
    async animate(t) {
      if (t.revision <= revision) return;
      revision = t.revision;
      cancel();
      if (!t.edgeId || reduced || t.kind === 'jump') return;
      const route = routes.get(t.edgeId);
      const target = board.querySelector<HTMLElement>('[aria-current=step]');
      const scene = target?.querySelector('.art');
      if (!route || !target || !scene) return;
      const kind = transfers.get(t.edgeId) ?? 'data';
      const back = t.kind === 'back';
      const delivery = target.dataset.object==='truck' || target.dataset.object==='combined';
      packet.dataset.cargo = kind;
      packet.replaceChildren(illustration(delivery && !back ? 'truck' : kind==='data'?'transfer':kind));
      packet.style.offsetPath = 'path("' + route.getAttribute('d') + '")';
      packet.hidden = false;
      const flight = play(packet,[
        {offsetDistance:'0%',opacity:0,transform:'scale(.42)'},
        {offset:.14,opacity:1,transform:'scale(1)'},
        {offset:.72,opacity:1,transform:'scale(1)'},
        {offset:.85,offsetDistance:'100%',opacity:0,transform:'scale(.45)'},
        {offsetDistance:'100%',opacity:0},
      ],back);
      play(route,[{opacity:.5},{strokeWidth:3,opacity:1},{opacity:1}],back);
      play(scene,[
        {transform:'translateY(3px)',opacity:.64},
        {offset:.56,transform:'translateY(3px)',opacity:.75},
        {offset:.8,transform:'translateY(-5px)',opacity:1},
        {transform:'none',opacity:1},
      ]);
      const part = (selector:string, frames:Keyframe[]) => {
        for(const element of scene.querySelectorAll(selector)) play(element,frames);
      };
      part('.print',[{clipPath:'inset(0 0 100%)'},{offset:.56,clipPath:'inset(0 0 100%)'},{clipPath:'inset(0)'}]);
      part('.settle',[{translate:'0 -18px',opacity:0},{offset:.74,opacity:0},{translate:'0 0',opacity:1}]);
      part('.wheel',[{rotate:'-260deg'},{rotate:'0deg'}]);
      part('.arm',[{rotate:'-22deg'},{offset:.73,rotate:'0deg'},{rotate:'-6deg'},{rotate:'0deg'}]);
      part('.lift',[{translate:'0 -27px'},{translate:'0 0'}]);
      part('.inspect',[{translate:'-50px -35px'},{translate:'0 0'}]);
      part('.pick',[{translate:'0 0'},{offset:.4,translate:'0 0'},{offset:.7,translate:'26px -9px'},{translate:'61px 34px'}]);
      part('.reach',[{rotate:'0deg'},{offset:.62,rotate:'-17deg'},{rotate:'0deg'}]);
      await flight;
      if (revision === t.revision) cancel();
    },
    cancel, destroy:cancel,
    setSpeed(value) {
      speed = value;
      for (const animation of running) animation.updatePlaybackRate(value);
    },
    setReducedMotion(value) {
      reduced = value;
      if (value) cancel();
    },
  };
}
