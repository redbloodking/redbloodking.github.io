// Orthographic rendering of the fsaverage5 cortical surface, with no GPU dependency.
(() => {
  if (typeof cortexData === 'undefined') return;
  const canvas = document.getElementById('brain');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const mesh = Uint8Array.from(atob(cortexData), c => c.charCodeAt(0));
  const count = 10242;
  const faces = new Uint16Array(mesh.buffer, count * 8);
  const {width:w, height:h} = canvas;
  const x = new Float32Array(count*2), y = x.slice(), z = x.slice();
  const depth = new Float32Array(w*h);
  const frame = ctx.createImageData(w,h);
  const pixels = new Uint32Array(frame.data.buffer);
  const start = [-.31,.25];
  let [yaw,pitch] = start, queued = false, pointer = null;
  const palette = new Uint32Array(256);
  function colors() {
    const dark = document.documentElement.dataset.theme === 'dark';
    const a = dark ? [56,108,206] : [65,146,255], b = dark ? [166,223,255] : [4,38,152];
    for (let i=0; i<256; i++) {
      const k = i/255;
      const [r,g,bv] = a.map((v,j) => Math.round(v + k*(b[j]-v)));
      palette[i] = (Math.round(125+130*k)<<24) | (bv<<16) | (g<<8) | r;
    }
  }
  function project() {
    const c = Math.cos(yaw), s = Math.sin(yaw), u = Math.cos(pitch), v = Math.sin(pitch);
    let extent = 0;
    const scale = 3.82;
    for (let i=0; i<count*2; i++) {
      const a = 128-mesh[4*i+1], b = 128-mesh[4*i+2], d = 128-mesh[4*i];
      const depth0 = c*d - s*a;
      x[i] = w/2 + scale*(c*a+s*d);
      y[i] = h/2 + scale*(u*b+v*depth0);
      z[i] = scale*(u*depth0-v*b);
      extent = Math.max(extent,Math.abs(y[i] - h/2));
    }
    if (extent > h/2 - 48) {
      const fit = (h/2 - 48)/extent;
      for (let i=0; i<x.length; i++) {
        x[i] = w/2 + fit*(x[i]-w/2);
        y[i] = h/2 + fit*(y[i]-h/2);
        z[i] *= fit;
      }
    }
  }
  // Rasterize a depth map first, then scatter a fixed set of dots on each visible triangle.
  function render() {
    queued = false;
    project();
    pixels.fill(0);
    depth.fill(-1000);
    let seed = 12;
    for (let pass=0; pass<2; pass++) {
      for (let off=0; off<=count; off+=count) {
        for (let f=0; f<faces.length; f+=3) {
          const a=off+faces[f], b=off+faces[f+1], c=off+faces[f+2];
          const X=x[a], Y=y[a], Z=z[a];
          const dx=x[b]-X, dy=y[b]-Y, dz=z[b]-Z;
          const ex=x[c]-X, ey=y[c]-Y, ez=z[c]-Z;
          const cross=dx*ey-dy*ex;
          if (Math.abs(cross)<.05) continue;
          if (pass===0) {
            const xmin=Math.max(0,Math.ceil(Math.min(X,x[b],x[c]))), xmax=Math.min(w-1,Math.max(X,x[b],x[c]));
            const ymin=Math.max(0,Math.ceil(Math.min(Y,y[b],y[c]))), ymax=Math.min(h-1,Math.max(Y,y[b],y[c]));
            const ux=ey/cross, vx=-dy/cross;
            for (let j=ymin; j<=ymax; j++) {
              let l=(xmin-X)*ux-(j-Y)*ex/cross, m=(xmin-X)*vx+(j-Y)*dx/cross;
              for (let i=xmin; i<=xmax; i++, l+=ux, m+=vx) {
                if (l<0 || m<0 || l+m>1) continue;
                const k=j*w+i, D=Z+l*dz+m*ez;
                if (D>depth[k]) depth[k]=D;
              }
            }
          } else {
            const ambient=(mesh[4*a+3]+mesh[4*b+3]+mesh[4*c+3])/3;
            const tone=Math.max(.08,Math.min(1, .23+(ambient-95)/185 + (.5-Z/600)*.33));
            const nx=dy*ez-dz*ey, ny=dz*ex-dx*ez;
            const area=Math.sqrt(nx*nx+ny*ny+cross*cross);
            const samples=Math.min(110, Math.ceil(area*.058));
            for (let i=0; i<samples; i++) {
              seed = (Math.imul(1664525,seed)+1013904223)>>>0;
              let l=(seed&65535)/65536, m=(seed>>>16)/65536;
              if (l+m>1) { l=1-l; m=1-m; }
              const px=Math.round(X+l*dx+m*ex), py=Math.round(Y+l*dy+m*ey);
              if (px<2 || py<2 || px>=w-2 || py>=h-2) continue;
              const k=py*w+px;
              if (depth[k]>Z+l*dz+m*ez+4) continue;
              const dot=palette[Math.round(tone*255)];
              pixels[k]=dot;
              pixels[k+1]=pixels[k+w]=pixels[k-1]=pixels[k-w]=dot;
              if ((seed&7)<3) pixels[k-w-1]=pixels[k-w+1]=pixels[k+w-1]=pixels[k+w+1]=dot;
            }
          }
        }
      }
    }
    ctx.putImageData(frame,0,0);
  }
  function request() {
    pitch=Math.max(-1.5,Math.min(1.5,pitch));
    if (!queued) {queued=true; requestAnimationFrame(render);}
  }
  function reset() { [yaw,pitch]=start; request(); }
  canvas.addEventListener('pointerdown',e => {
    if (e.button!==0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    pointer=[e.clientX,e.clientY,yaw,pitch];
  });
  canvas.addEventListener('pointermove',e => {
    if (!pointer || !e.isPrimary) return;
    const speed=4/canvas.clientWidth;
    yaw=pointer[2]+(e.clientX-pointer[0])*speed;
    pitch=pointer[3]+(e.clientY-pointer[1])*speed;
    request();
  });
  canvas.onlostpointercapture = () => {pointer=null;};
  canvas.onkeydown = e => {
    if (e.key==='Home') reset();
    else if (e.key==='ArrowLeft') yaw-=.16;
    else if (e.key==='ArrowRight') yaw+=.16;
    else if (e.key==='ArrowUp') pitch-=.16;
    else if (e.key==='ArrowDown') pitch+=.16;
    else return;
    e.preventDefault();
    request();
  };
  document.getElementById('reset').onclick=reset;
  window.addEventListener('themechange',() => {colors(); request();});
  colors();
  render();
  canvas.closest('figure').hidden=false;
})();
