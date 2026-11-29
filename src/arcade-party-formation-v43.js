/* Shared 360-wide battlefield coordinates for the three deployed support seats. */
(function(root) {
  'use strict';
  const radius = 56, halfWidth = Math.sqrt(3)*radius/2;
  const offsets = Object.freeze({
    front:Object.freeze({x:0,y:-radius}),
    wing:Object.freeze({x:halfWidth,y:radius/2}),
    rear:Object.freeze({x:-halfWidth,y:radius/2})
  });
  const vertices = Object.values(offsets);
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const clearance = 29;

  // Move one centroid for all three vertices. Clamping individual units at a
  // wall shortens the sides and can park a sprite directly over the hitpoint.
  function anchor(hero,width,height,previous,dx=0,dy=0) {
    const left=22+halfWidth,right=width-left,top=22+radius,bottom=height-22-radius/2;
    // Leave one clearance radius beyond the preferred position so a vertex
    // can round the pilot at a wall. The central shield lane stays aligned.
    const cornerRoom=clearance*Math.min(1,Math.abs(hero.x-width/2)/70);
    let x=clamp(hero.x+dx,left+clearance,right-clearance);
    let y=clamp(hero.y-8+dy,top+cornerRoom,bottom-cornerRoom);
    const goalX=x,goalY=y;
    if (previous) {
      previous.x=clamp(previous.x,left,right);previous.y=clamp(previous.y,top,bottom);
      const travel=Math.hypot(x-previous.x,y-previous.y);
      if (travel>7 && travel<80) {
        x=previous.x+(x-previous.x)*7/travel;
        y=previous.y+(y-previous.y)*7/travel;
      }
    }
    for (const vertex of vertices) {
      // The three exclusion circles are disjoint. If a clamped vertex gets
      // close, slide the whole triangle around the pilot inside the same walls.
      const cx=hero.x-vertex.x,cy=hero.y-vertex.y,gap=Math.hypot(x-cx,y-cy);
      if (gap>=clearance) continue;
      let best=Infinity,bx=x,by=y;
      function candidate(px,py) {
        if (px<left-1e-8||px>right+1e-8||py<top-1e-8||py>bottom+1e-8) return;
        const cost=(px-x)**2+(py-y)**2;
        if (cost<best) {best=cost;bx=px;by=py;}
      }
      if (gap>1e-6) candidate(cx+(x-cx)*clearance/gap,cy+(y-cy)*clearance/gap);
      // When the destination is on the other side of a vertex, follow the
      // circle tangent instead of letting the pilot push the squad to a corner.
      if (previous && (goalX-x)**2+(goalY-y)**2>9 && Math.hypot(goalX-cx,goalY-cy)>clearance) {
        const from=Math.atan2(previous.y-cy,previous.x-cx);
        const to=Math.atan2(goalY-cy,goalX-cx),turn=2*Math.PI;
        let bestRoute=Infinity;
        for (const sign of [-1,1]) {
          const sweep=(sign*(to-from)+turn)%turn;
          const angle=from+sign*Math.min(.22,sweep);
          const px=cx+clearance*Math.cos(angle),py=cy+clearance*Math.sin(angle);
          if (px<left||px>right||py<top||py>bottom) continue;
          const cost=(px-goalX)**2+(py-goalY)**2;
          if (cost<bestRoute) {bestRoute=cost;bx=px;by=py;}
        }
        if (bestRoute<Infinity) {x=bx;y=by;continue;}
      }
      for (const edge of [left,right]) {
        if (Math.abs(edge-cx)>clearance) continue;
        const reach=Math.sqrt(clearance**2-(edge-cx)**2);
        candidate(edge,cy-reach);candidate(edge,cy+reach);
      }
      for (const edge of [top,bottom]) {
        if (Math.abs(edge-cy)>clearance) continue;
        const reach=Math.sqrt(clearance**2-(edge-cy)**2);
        candidate(cx-reach,edge);candidate(cx+reach,edge);
      }
      // At the exact center all directions are equally close.
      if (best===Infinity) {
        candidate(cx,cy-clearance);candidate(cx,cy+clearance);
        candidate(cx-clearance,cy);candidate(cx+clearance,cy);
      }
      x=bx;y=by;
    }
    const result=previous||{};result.x=x;result.y=y;
    return result;
  }

  const api={offsets,anchor};
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.HapilPartyFormation=api;
})(typeof globalThis==='object'?globalThis:this);
