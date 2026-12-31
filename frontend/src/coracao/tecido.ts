/** Material dos tecidos: textura de músculo e gordura, corte com parede maciça, transparência de contorno, seleção e ativação elétrica. */
import * as THREE from "three";
import { GLSL_ATIVACAO, GLSL_DEFORMA } from "./geometria";
import type { Unif } from "./pecas";

export interface UnifTecido extends Unif { uSel: THREE.IUniform<number>; uFant: THREE.IUniform<number>; uValv: THREE.IUniform<number>; uPlano: THREE.IUniform<THREE.Vector4>; uLesC: THREE.IUniform<THREE.Vector3>; uLesT: THREE.IUniform<THREE.Vector3>; uLes: THREE.IUniform<THREE.Vector2>; uTipo: THREE.IUniform<number>; uOp: THREE.IUniform<number> }
export const unifTecido = (tipo: number): UnifTecido => ({ uSel: { value: 0 }, uFant: { value: 0 }, uValv: { value: 0 }, uPlano: { value: new THREE.Vector4(0, 0, 0, 1) }, uLesC: { value: new THREE.Vector3() }, uLesT: { value: new THREE.Vector3(1, 0, 0) }, uLes: { value: new THREE.Vector2(0, 0.5) }, uTipo: { value: tipo }, uOp: { value: 1 } });

const VERT = (valv: boolean) => `
${GLSL_DEFORMA}
varying vec3 vP; varying vec3 vMundo; uniform vec3 uLesC; uniform vec3 uLesT; uniform vec2 uLes; uniform float uValv; ${valv ? "attribute vec3 aFecha; attribute vec3 aAbre;" : ""}
vec3 molda(vec3 p){
  ${valv ? "p+=uValv>0.?aFecha*uValv:aAbre*(-uValv);" : ""}
  if(uLes.x>0.){ vec3 l=p-uLesC; float a=dot(l,uLesT); p-=(l-uLesT*a)*uLes.x*exp(-a*a/(uLes.y*uLes.y))*step(length(l),1.6); }
  return deforma(p);
}`;
// Tampa do corte: através do plano de corte, uma face de trás só se vê se o raio entrou em tecido maciço.
// Nesses pixels usamos a cor e a normal do próprio plano, o que dá uma secção cheia sem geometria extra.
const TAMPA = `
uniform vec4 uPlano;
bool tampa(out vec3 q){ if(gl_FrontFacing) return false; vec3 rd=vMundo-cameraPosition; float t=-(dot(uPlano.xyz,cameraPosition)+uPlano.w)/dot(uPlano.xyz,rd); q=cameraPosition+rd*t; return t>0.&&t<1.; }`;
const RUIDO = `
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

export function materialTecido(partilha: Unif, u: UnifTecido, cor: number, o: { musculo?: boolean; valvula?: boolean; fechada?: boolean; corte: boolean; fantasma: boolean }) {
  const tampa = o.corte && !!o.fechada && !o.fantasma;
  // translúcidos: material leve (sem reflexos nem textura), porque se sobrepõem muitas camadas
  const m = o.fantasma ? new THREE.MeshLambertMaterial({ color: cor, side: THREE.FrontSide, transparent: true, depthWrite: false })
    : new THREE.MeshPhysicalMaterial({ color: cor, roughness: o.musculo ? 0.5 : 0.4, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35, side: THREE.DoubleSide });
  const chave = [o.musculo, o.valvula, tampa, o.fantasma].map((x) => (x ? 1 : 0)).join("");
  m.customProgramCacheKey = () => `tecido${chave}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, partilha, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${VERT(!!o.valvula)}\n${o.musculo ? "attribute float aGord; varying float vGord;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvP=position; transformed=molda(transformed);${o.musculo ? " vGord=aGord;" : ""}`)
      .replace("#include <project_vertex>", "#include <project_vertex>\nvMundo=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vP; varying vec3 vMundo; uniform float uSel; uniform float uFant; uniform float uTipo; uniform float uEl; uniform float uOp; ${o.musculo ? "varying float vGord;" : ""}\n${RUIDO}\n${GLSL_ATIVACAO}\n${tampa ? TAMPA : ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 pq=vP; bool ehT=false; ${tampa ? "vec3 qT; ehT=tampa(qT); if(ehT) pq=qT;" : ""}
        ${o.musculo && !o.fantasma ? `float fib=n3(pq*vec3(9.,2.6,9.)+n3(pq*2.)*4.); float gr=n3(pq*3.1); diffuseColor.rgb*=.78+.2*fib+.2*gr;
        if(ehT){ diffuseColor.rgb=mix(diffuseColor.rgb*.8,vec3(.5,.1,.09),.5)*(.8+.3*n3(pq*vec3(5.,16.,5.))); }
        else { float gd=smoothstep(.34,.8,vGord*(.6+.7*gr)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.6,.27)*(.86+.24*fib),gd*.72*(1.-uFant)); }` : "if(ehT) diffuseColor.rgb*=.72;"}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        ${tampa ? "if(ehT) normal=normalize((viewMatrix*vec4(-uPlano.xyz,0.)).xyz);" : ""}
        ${o.musculo && !o.fantasma ? "if(!ehT){ float b=n3(vP*vec3(9.,3.,9.)+n3(vP*2.)*4.); vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition); vec3 r1=cross(dy,normal),r2=cross(normal,dx); float dt=dot(dx,r1); vec3 g=sign(dt)*(dFdx(b)*r1+dFdy(b)*r2); normal=normalize(abs(dt)*normal-g*.018); }" : ""}`)
      .replace("#include <opaque_fragment>", `
        float bordo=1.-abs(dot(normal,normalize(vViewPosition)));
        ${o.fantasma ? "diffuseColor.a=mix(1.,mix(.045,.62,pow(bordo,2.4)),uFant)*uOp; outgoingLight=mix(outgoingLight,diffuseColor.rgb*(.55+.9*bordo),uFant*.7);" : ""}
        if(uEl>=0.&&uTipo>=0.){ float ta=uTipo<.5?length(vP-vec3(-5.,2.9,-.9))*.0095:.168+uAtv(vP); float dt2=uEl-ta; float o1=smoothstep(-.004,.003,dt2)*exp(-dt2*dt2/.0007); float o2=(dt2<0.||uEl>ta+(uTipo<.5?.12:.24))?0.:.3; outgoingLight+=vec3(1.,.62,.1)*o1*.85+vec3(.75,.24,.05)*o2*.5; ${o.fantasma ? "diffuseColor.a=max(diffuseColor.a,(o1*.6+o2*.3)*uOp);" : ""} }
        outgoingLight+=vec3(.1,.62,.85)*uSel*(.16+.95*pow(bordo,2.));
        ${o.fantasma ? "diffuseColor.a=max(diffuseColor.a,uSel*(.3+.5*bordo));" : ""}
        #include <opaque_fragment>`);
  };
  return m;
}
/** Passagem invisível que escreve o número da estrutura em cada pixel: serve para clicar e para colocar legendas só no que está à vista. */
export function materialId(partilha: Unif, u: UnifTecido, id: number, o: { valvula?: boolean }) {
  const cod = [(id & 255) / 255, ((id >> 8) & 255) / 255];
  return new THREE.ShaderMaterial({
    uniforms: { ...partilha, ...u, uId: { value: new THREE.Vector2(cod[0], cod[1]) } }, side: THREE.DoubleSide, clipping: true,
    vertexShader: `#include <common>\n#include <clipping_planes_pars_vertex>\n${VERT(!!o.valvula)}\nvoid main(){ vP=position; vec3 t=molda(position); vec4 mvPosition=modelViewMatrix*vec4(t,1.); vMundo=(modelMatrix*vec4(t,1.)).xyz; gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}`,
    fragmentShader: `#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec3 vP; varying vec3 vMundo; uniform vec2 uId;\nvoid main(){\n#include <clipping_planes_fragment>\ngl_FragColor=vec4(uId,0.,1.); }`,
  });
}
