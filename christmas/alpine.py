"""Blender 4.3: blender -b -t 2 -P alpine.py"""
import bpy, random, math, os
from math import sin,cos,pi
from mathutils import Vector
random.seed(172)
bpy.ops.wm.read_factory_settings(use_empty=True)
# Generate mesh batches by surface type. Local front is -Y.
parts={}
def surface(name,c,rough=.75):
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes.get("Principled BSDF")
 n.inputs["Base Color"].default_value=(*c,1)
 n.inputs["Roughness"].default_value=rough
 if name=="Amber":
  n.inputs["Emission Color"].default_value=(1,.38,.066,1)
  n.inputs["Emission Strength"].default_value=1.7
 parts[m]=([],[],[])
 return m
log=surface("Cedar",(.21,.073,.022))
trim=surface("Oak",(.075,.023,.012))
ice=surface("Powder",(.74,.82,.96),.84)
lamp=surface("Amber",(1,.49,.13))
stone=surface("Brick",(.16,.056,.033))
def piece(m,v,f,smooth=False):
 V,F,S=parts[m];k=len(V);V.extend(v);F.extend([tuple(a+k for a in face) for face in f]);S.extend([smooth]*len(f))
def box(m,x,y,z,w,d,h,a=0):
 v=[]
 for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
  v.append((x+(i*w*cos(a)-k*h*sin(a))/2,y+j*d/2,z+(i*w*sin(a)+k*h*cos(a))/2))
 piece(m,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def timber(z,w,depth):
 for y in [-depth,depth]:
  v=[(x*w,y+.071*cos(k*pi/4),z+.093*sin(k*pi/4)) for x in [-1,1] for k in range(8)]
  piece(log,v,[(i,(i+1)%8,8+(i+1)%8,8+i) for i in range(8)]+[tuple(range(7,-1,-1)),tuple(range(8,16))],True)
box(trim,0,0,.78,2.14,1.84,1.76)
for i in range(18):
 z=i*.151
 timber(z,1.18 if i<11 else max(.09,(2.69-z)/.88),.94)
for k in [-1,1]:
 for i in range(11):box(log,k*1.074,0,i*.151,.087,2.09,.14)
 box(trim,k*.64,0,2.101,1.82,2.44,.14,-k*.738)
 box(log,k*.64,-1.235,2.101,1.85,.095,.11,-k*.738)
# A single irregular blanket with rolled front edge, ridge and low drifts.
nx,ny=32,14
v=[];f=[]
for j in range(ny+1):
 for i in range(nx+1):
  x=(i/nx-.5)*2.75;y=(j/ny-.5)*2.62
  z=2.95-.89*abs(x)+.036*sin(x*6+y*3)+.029*cos(6*y-x)+random.uniform(-.016,.016)
  if i in (0,nx):z-=.09+.05*cos(y*8)
  if j in (0,ny):z-=.09+random.random()*.091
  v.append((x,y,z))
  if i*j:
   t=len(v)-1;f.append((t-nx-2,t-nx-1,t,t-1))
for ids in [list(range(nx+1)),[i*(nx+1)+nx for i in range(ny+1)],list(range((nx+1)*(ny+1)-1,ny*(nx+1)-1,-1)),[i*(nx+1) for i in range(ny,-1,-1)]]:
 for a,b in zip(ids,ids[1:]):
  p=len(v)
  for idx in [a,b]:
   x,y,z=v[idx];v.append((x*.952,y*.95,2.728-abs(x)*.9-random.random()*.083))
  f.append((a,p,p+1,b))
piece(ice,v,f,True)
for x,z,r in [(-.54,.86,.55),(.54,.86,.55),(0,1.955,.373)]:
 box(trim,x,-1.032,z,r+.127,.108,r+.15)
 box(lamp,x,-1.094,z,r,.025,r*1.07)
 for k in [-1,0,1]:
  box(log,x+k*r*.5,-1.123,z,.032,.069,r*1.09)
  box(log,x,-1.123,z+k*r*.536,r,.069,.034)
 box(ice,x,-1.137,z-r*.56,r+.16,.14,.057)
box(stone,.695,.22,2.46,.29,.31,.97)
box(trim,.695,.22,2.96,.37,.375,.087)
box(ice,.695,.22,3.024,.38,.39,.084)
for m,(v,f,s) in parts.items():
 me=bpy.data.meshes.new(m.name);me.from_pydata(v,[],f);me.update()
 for p,b in zip(me.polygons,s):p.use_smooth=b
 ob=bpy.data.objects.new(m.name,me);bpy.context.collection.objects.link(ob);me.materials.append(m)
 uv=me.uv_layers.new()
 for p in me.polygons:
  for l in p.loop_indices:
   x,y,z=me.vertices[me.loops[l].vertex_index].co
   uv.data[l].uv=((x if abs(p.normal.x)<.72 else y)*.6,z*1.4+.03*sin(x*3))
bpy.ops.export_scene.gltf(filepath=os.path.abspath("Alpine.glb"),export_format="GLB",export_yup=True,export_cameras=False,export_lights=False)
