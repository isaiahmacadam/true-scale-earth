# Run in Blender 4.5.3. Record source joint transforms, UV seams and polygon corners.
import bpy,glob,os,json
from mathutils import Matrix
C=Matrix.Rotation(-1.57079632679,4,'X')
def save(file,d):
 with open(file,'w') as o:json.dump(d,o,separators=(',',':'))
def capture(b):
 m=C@rig.matrix_world@b.matrix
 return [*m.translation,*m.to_quaternion()]
for file in sorted(glob.glob('*.fbx')):
 if os.path.isfile(file+'.json'):continue
 bpy.ops.wm.read_factory_settings(use_empty=True)
 move=file.endswith('.max.fbx')
 bpy.ops.import_scene.fbx(filepath=os.path.abspath(file),use_image_search=False,use_anim=move)
 s=bpy.context.scene;rig=next(o for o in s.objects if o.type=='ARMATURE')
 name=lambda k:k.replace('Bip01 ','')
 pose=lambda:{name(b.name):capture(b) for b in rig.pose.bones if 'Nub' not in b.name}
 if move:
  frames=[]
  for i in range(1,int(rig.animation_data.action.frame_range.y)+1):
   s.frame_set(i);frames.append(pose())
  save(file+'.json',frames);print('OUT',file,len(frames));continue
 o=max([o for o in s.objects if o.type=='MESH'],key=lambda m:len(m.data.vertices))
 M=C@o.matrix_world;N=M.to_3x3().inverted().transposed();mesh=o.data
 mesh.calc_loop_triangles()
 vertices=[];faces=[];indices={};uv=mesh.uv_layers.active.data
 mats=[m.name.lower() for m in mesh.materials]
 for face in mesh.loop_triangles:
  tri=[]
  for i in face.loops:
   v=mesh.vertices[mesh.loops[i].vertex_index];u=uv[i].uv;key=(v.index,*u,face.material_index)
   if key not in indices:
    indices[key]=len(vertices)
    weights={name(o.vertex_groups[w.group].name):w.weight for w in v.groups if w.weight>.0001}
    vertices.append([[*(M@v.co)],[*(N@v.normal).normalized()],[u.x,1-u.y],face.material_index,weights])
   tri.append(indices[key])
  faces.append(tri)
 save(file+'.json',dict(bind=pose(),materials=mats,verts=vertices,faces=faces));print('OUT',file,mats,len(vertices),len(faces))
