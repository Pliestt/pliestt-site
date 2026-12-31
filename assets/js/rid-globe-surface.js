export const fragment=`#version 300 es
precision highp float;
uniform sampler2D atlas,cloud;
uniform vec2 weather;
uniform vec2 size;
uniform vec3 center;
uniform float zero;
uniform bool grid;
out vec4 color;
const float pi=3.14159265359;
void main(){
  vec2 p=(gl_FragCoord.xy-size*.5)/center.z;
  float r=length(p);
  if(r>1.+1./center.z){color=vec4(0.);return;}
  float z=sqrt(max(0.,1.-dot(p,p)));
  float north=p.y*cos(center.y)+z*sin(center.y);
  float forward=z*cos(center.y)-p.y*sin(center.y);
  float u=center.x+atan(p.x,forward)/(2.*pi);
  float v=.5-asin(clamp(north,-1.,1.))/pi;
  vec2 uv=vec2(u,v);
  // Keep gradients local when atan jumps a full turn near a pole.
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=round(dx.x);
  dy.x-=round(dy.x);
  vec3 surface=textureGrad(atlas,uv,dx,dy).rgb;
  if(weather.y>0.){
    // Intersect the same orthographic ray with the higher, concentric shell.
    vec2 q=p/1.005;
    float h=sqrt(max(0.,1.-dot(q,q)));
    float n=q.y*cos(center.y)+h*sin(center.y);
    float f=h*cos(center.y)-q.y*sin(center.y);
    vec2 st=vec2(center.x+atan(q.x,f)/(2.*pi),.5-asin(clamp(n,-1.,1.))/pi);
    vec2 a=dFdx(st),b=dFdy(st);
    a.x-=round(a.x);
    b.x-=round(b.x);
    float low=textureGrad(cloud,st-vec2(weather.x,0.),a,b).a*weather.y;
    float high=textureGrad(cloud,vec2(st.x-weather.x*1.43-.37,1.-st.y),a,b).a*weather.y*.45;
    surface=mix(surface,vec3(1.),low+high-low*high);
  }
  if(grid){
    vec2 deg=vec2(u-zero,.5-v)*vec2(360.,180.);
    vec2 stepPx=max((abs(dx)+abs(dy))*vec2(360.,180.),vec2(.0001));
    vec2 dist=abs(mod(deg+15.,30.)-15.)/stepPx;
    vec2 axes=abs(mod(deg+180.,360.)-180.)/stepPx;
    float line=min(dist.y,dist.x+smoothstep(4.,12.,stepPx.x));
    surface=mix(surface,vec3(.76,.84,.91),.32*(1.-smoothstep(.1,1.,line)));
    surface=mix(surface,vec3(.62,.96,.87),.75*(1.-smoothstep(.25,1.25,min(axes.x,axes.y))));
  }
  float edge=smoothstep(-.8,.8,(1.-r)*center.z);
  color=vec4(surface*(.76+.24*z)*edge,edge);
}`;export function clouds(gl,uniform){const weather=uniform('weather'),sampler=uniform('cloud');let texture;return sky=>{if(!sky){if(texture){gl.deleteTexture(texture);texture=null;gl.uniform1i(sampler,0);gl.uniform2f(weather,0,0);}return;}if(!texture){texture=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sky.source);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(sampler,1);}gl.uniform2f(weather,sky.wind,sky.alpha);};}