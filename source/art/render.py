# Blender 4.3, Cycles. All artwork and meshes are constructed in this file and geo.py.
from pathlib import Path
import bpy,math,sys,os
from mathutils import Vector,Quaternion, Euler
from math import sin,cos,pi,sqrt,radians
base=Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['trial']
mode=args[0]
output=Path(os.environ.get('STUDIO_OUT',str(base/'frames')))
output.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.render.film_transparent=True
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='WEBP';sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.quality=93
sc.render.use_persistent_data=True
sc.cycles.max_bounces=4;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=3
sc.cycles.use_denoising=False;sc.cycles.use_adaptive_sampling=False
sc.cycles.adaptive_threshold=.06
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=-.1
sc.world=bpy.data.worlds.new('Photographic studio');sc.world.use_nodes=True
env=sc.world.node_tree.nodes['Background']
env.inputs[0].default_value=(.72,.73,.79,1);env.inputs[1].default_value=.18
exec((base/'geo.py').read_text())
def lin(hex):
    return tuple(((int(hex[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)
def mat(name,h,r=.35,m=0,e=0,grain=0):
    a=bpy.data.materials.new(name);a.use_nodes=True;a.diffuse_color=lin(h)
    t=a.node_tree.nodes['Principled BSDF'];t.inputs['Base Color'].default_value=lin(h)
    t.inputs['Roughness'].default_value=r;t.inputs['Metallic'].default_value=m
    if e:
        t.inputs['Emission Color'].default_value=lin(h);t.inputs['Emission Strength'].default_value=e
    if grain:
        nodes=a.node_tree.nodes;link=a.node_tree.links.new
        n=nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=grain;n.inputs['Detail'].default_value=2.0
        b=nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.18;b.inputs['Distance'].default_value=.004
        link(n.outputs['Fac'],b.inputs['Height']);link(b.outputs['Normal'],t.inputs['Normal'])
    return a
ink=mat('Carbon','111214',.51,.04)
cap=mat('Graphite PBT','26272b',.41,.06,grain=145)
esc=mat('Smoke PBT','45474a',.44,.06,grain=145)
chalk=mat('Bone PBT','ede9e1',.4,.04,grain=150)
legend=mat('Porcelain','f3f2eb',.36,.04,.14)
ivory=mat('Paper','fcfbf7',.42,.06)
orange=mat('Signal PBT','ff4c03',.35,.02,.15,150)
metal=mat('Aluminium','abaeb6',.32,.92,0,310)
chrome=mat('Brushed nickel','c2c4c9',.22,.91)
frame=mat('Gunmetal','505358',.36,.86,grain=270)
accent=mat('Anodized copper','ff630f',.32,.5,.18)
glow=mat('Diode','ff5311',.26,.05,4)
sleeve=mat('Polymer','0e0e10',.29,.25)
rubber=mat('Rubber','070709',.63,0)
white=mat('Bright silver','dedfde',.24,.89)
def rect(w,h,r,N=10):
    return [((w/2-r)*x+r*cos((i+j/N)*pi/2),(h/2-r)*y+r*sin((i+j/N)*pi/2)) for i,(x,y) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))) for j in range(N+1)]
def slab(p,w,h,r,d,a,bevel=.02,rot=(0,0,0)):
    ll=rect(w,h,r);L=len(ll)
    vs=[(x,y,z) for z in (-d/2,d/2) for x,y in ll]
    fs=[tuple(range(L-1,-1,-1)),tuple(range(L,L*2))]+[(i,(i+1)%L,(i+1)%L+L,i+L) for i in range(L)]
    return move(mesh('Machined shell',vs,fs,a,bevel,5),p,rot)
def disk(p,r,d,a,bev=.009,N=48):
    return cyl('Turned',p,r,d,a,bev,'z',N)
def tor(p,r,w,a,axis=2):
    coords=[]
    for i in range(60):
        t=i/60*2*pi;xyz=[r*cos(t),r*sin(t)];xyz.insert(axis,0)
        coords.append([k+v for k,v in zip(p,xyz)])
    return tube('Ring',coords,w,a,loop=True)
fonts={}
def letter(label,p,size,a,style='bold',rot=(0,0,0),tracking=1):
    path={'bold':'inter/Inter_700Bold','mono':'dm-mono/DMMono_400Regular','plain':'inter/Inter_400Regular','display':'space-grotesk/SpaceGrotesk_700Bold'}[style]
    if style not in fonts:fonts[style]=bpy.data.fonts.load('/usr/share/fonts/truetype/artifacts/'+path+'.ttf')
    c=bpy.data.curves.new('Ink',type='FONT');c.font=fonts[style];c.body=label;c.align_x='CENTER';c.align_y='CENTER'
    c.size=size;c.space_character=tracking;c.extrude=.001;c.bevel_depth=.0015
    o=bpy.data.objects.new('Legend '+label,c);sc.collection.objects.link(o);o.data.materials.append(a);return move(o,p,rot)
def group(n,pos=(0,0,0)):
    obj=bpy.data.objects.new(n,None);sc.collection.objects.link(obj);obj.location=pos;return obj
def enclose(root):
    for obj in list(sc.objects):
        if not obj.parent and obj!=root and obj.type not in {'CAMERA','LIGHT','EMPTY'}:obj.parent=root
def keytop(a):
    profile=[(0,1.16,.128),(.017,1.169,.13),(.049,1.17,.132),(.115,1.157,.135),(.44,1.01,.139),(.491,.98,.14),(.515,.945,.148),(.528,.887,.15),(.529,.821,.145),(.527,.74,.141),(.523,.621,.125),(.519,.505,.09),(.514,.38,.07),(.511,.21,.038)]
    vs=[];fs=[]
    for j,(z,d,r) in enumerate(profile):
        loop=rect(d,d,r);L=len(loop);vs.extend([(x,y,z) for x,y in loop])
        if j:
            for i in range(L):
                x=(j-1)*L+i;y=(j-1)*L+(i+1)%L
                fs.append((x,y,y+L,x+L))
    fs.extend([tuple(range(L-1,-1,-1)),tuple(range(len(vs)-L,len(vs)))])
    return mesh('Double-shot keycap',vs,fs,a)
def icon(k,a):
    z=.52
    def line(pts,w=.022,curve=False,loop=False):
        return tube('Line',[(x,y,z) for x,y in pts],w,a,curve,loop)
    def seg(x,y,u,v,w=.054):
        return box('Stroke',((x+u)/2,(y+v)/2,z-.004),(math.hypot(x-u,y-v)+w*.55,w,.021),a,.007,3,(0,0,math.atan2(v-y,u-x)))
    if k=='code':
        for sign in (-1,1):
            seg(sign*.2,.134,sign*.328,.009,.066);seg(sign*.2,-.119,sign*.328,.009,.066)
        seg(-.068,-.2,.068,.21,.067)
    if k=='bug':
        line([(-.135,-.08),(-.135,.055),(-.12,.1),(.12,.1),(.135,.055),(.135,-.08),(0,-.21)],.019,True,True)
        line([(-.078,.1),(0,.2),(.078,.1)],.019,True)
        seg(0,-.19,0,-.03,.035)
        for s in (-1,1):
            line([(s*.13,.045),(s*.205,.09),(s*.22,.138)],.019,True)
            line([(s*.13,-.095),(s*.197,-.12),(s*.213,-.18)],.019,True)
            seg(s*.13,-.021,s*.234,-.021,.04)
    if k=='terminal':
        seg(-.22,.15,-.068,0);seg(-.22,-.15,-.068,0);seg(.027,-.138,.22,-.138)
    if k=='cmd':
        for s in (-1,1):
            for u in (-1,1):tor((s*.148,u*.148,z),.068,.021,a)
            seg(s*.08,-.147,s*.08,.147,.042);seg(-.147,s*.08,.147,s*.08,.042)
    if k=='enter':
        line([(.246,.16),(.246,-.054),(-.206,-.054)],.028)
        seg(-.221,-.055,-.094,.075,.056);seg(-.221,-.055,-.094,-.18,.056)
    if k=='branch':
        for x,y in ((-.126,.16),(-.126,-.158),(.147,.16)):tor((x,y,z),.058,.021,a)
        seg(-.126,-.1,-.126,.102,.044)
        line([(-.122,-.092),(-.046,-.032),(.088,.002),(.146,.106)],.021,True)
    if k=='shift':
        line([(-.104,-.18),(.104,-.18),(.104,-.01),(.226,-.01),(0,.2),(-.226,-.01),(-.104,-.01)],.02,False,True)
    if k=='braces':
        for u in (1,-1):
            line([(u*.079,.193),(u*.143,.164),(u*.157,.055),(u*.207,0),(u*.157,-.055),(u*.143,-.164),(u*.079,-.193)],.028,True)
    if k=='esc':letter('esc',(0,.036,.528),.375,a,'display')
def pad():
    # Layered milled chassis, fasteners, switch plate and light pipes.
    slab((0,0,-.46),4.01,4.09,.343,.155,rubber,.059)
    slab((0,0,-.329),4.14,4.215,.38,.205,frame,.074)
    slab((0,0,-.225),4.126,4.203,.37,.073,sleeve,.022)
    slab((0,0,-.202),4.121,4.202,.37,.023,accent,.007)
    slab((0,0,-.008),4.165,4.248,.382,.348,metal,.05)
    slab((0,.026,.166),3.85,3.863,.249,.044,chrome,.015)
    slab((0,.026,.179),3.785,3.803,.216,.059,ink,.021)
    slab((0,.026,.192),3.73,3.74,.214,.049,sleeve,.014)
    for sx in (-1,1):
        for sy in (-1,1):
            x=sx*1.892;y=sy*1.914
            disk((x,y,.166),.083,.01,ink,.004)
            disk((x,y,.172),.068,.01,chrome,.004)
            disk((x,y,.178),.035,.01,sleeve,.003,6)
        for i in range(22):
            box('Vent',(sx*2.081,-1.405+i*.078,-.009),(.022,.037,.198),ink,.01)
    # Recessed front branding and status lamps.
    letter('IMAD  SALAMAH',(-.98,-2.128,-.012),.16,ink,'bold',(pi/2,0,0),1.18)
    for i in range(3):
        x=1.255+i*.134
        cyl('Gasket',(x,-2.124,-.009),.047,.012,sleeve,.004,'y')
        cyl('LED',(x,-2.132,-.009),.03,.01,glow,.004,'y')
    slab((.64,-2.125,-.01),.61,.112,.055,.022,frame,.01,(pi/2,0,0))
    slab((.64,-2.135,-.01),.552,.063,.03,.011,ink,.004,(pi/2,0,0))
    slab((.64,-2.141,-.01),.48,.018,.008,.008,metal,.002,(pi/2,0,0))
    casing=group('Enclosure');enclose(casing)
    rig=group('Keyboard');casing.parent=rig
    keys=[];centers=[]
    labels=['esc','braces','terminal','branch','code','bug','shift','cmd','enter']
    for j,k in enumerate(labels):
        x=1.219*((j%3)-1);y=1.219*(1-j//3)+.025
        centers.append((x,y))
        slab((x,y,.264),.86,.86,.09,.115,frame,.025)
        slab((x,y,.339),.768,.768,.082,.09,sleeve,.033)
        slab((x,y,.417),.477,.477,.04,.114,accent if j==4 else ink,.018)
        for t in (0,pi/2):box('Stem',(x,y,.524),(.422,.146,.221),orange if j==4 else sleeve,.018,3,(0,0,t))
        enclose(casing)
        key=group(k,(x,y,.342))
        keytop(orange if j==4 else chalk if j==8 else esc if j==0 else cap)
        icon(k,ink if j==8 or j==4 else legend)
        enclose(key);key.parent=rig;keys.append(key)
    def pose(t):
        rig.rotation_euler=(radians(-5-23*t*t),radians(-5+13*t),radians(-30+71*t))
        rig.location=(0,0,-.158-.48*t*t)
        for j,key in enumerate(keys):
            x,y=centers[j]
            lift=.213*(1-t)**4 +1.68*t*t if j==4 else (.92+(8-j)*.046)*t*t
            key.location=(x*(1+.096*t),y*(1+.096*t),.342+lift)
            key.rotation_euler=(0,0,0)
    return pose
def aim(ob,target):
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,power,w,h,col,target=(0,0,0)):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='RECTANGLE'
    data.size=w;data.size_y=h;data.color=col
    ob=bpy.data.objects.new(name,data);sc.collection.objects.link(ob);ob.location=p;aim(ob,target)
def studio(scale):
    global cam
    cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Product'));sc.collection.objects.link(cam);sc.camera=cam
    cam.location=(0,-10.86,12.85);aim(cam,(0,0,0));cam.data.lens=36*cam.location.length/scale;cam.data.clip_end=100
    light('Softbox',(-4,-4,8),700,5.5,3.8,(1,.972,.925))
    light('Rear strip',(1,6,3.5),245,5,.94,(.83,.888,1))
    light('Edge',(-5,2,.7),335,1.4,5.6,(.9,.917,1))
    light('Light pipe',(5,-1,2.5),218,1,4.5,(1,.945,.895))
    light('Fill',(1,-6,.7),134,4.9,2.9,(1,.844,.785))
    light('Amber edge',(3.8,3,-1.8),120,3,.48,(1,.22,.04))
def render(name,size,samples,quality):
    sc.render.resolution_x=sc.render.resolution_y=size
    sc.cycles.samples=samples
    sc.render.image_settings.quality=quality
    sc.render.filepath=str(output/(name+'.webp'))
    bpy.ops.render.render(write_still=True)
if mode=='skills':
    exec((base/'skills.py').read_text())
    sys.exit(0)
if mode in ('trial','board','still','press'):
    pose=pad();studio(6.26)
    if mode=='press':
        # Compress the raised code key to the neighbouring caps, then past them.
        pose(0)
        key=bpy.data.objects['code']
        # Save only the centre 40% of the frame. The page layers this crop
        # over the static pose while the orange key travels.
        sc.render.use_border=True
        sc.render.use_crop_to_border=True
        sc.render.border_min_x=.3
        sc.render.border_max_x=.7
        sc.render.border_min_y=.4
        sc.render.border_max_y=.8
        for i,travel in enumerate((.151,.298),1):
            key.location.z=.342+.213-travel
            render('press%d'%i,1080,20,93)
    elif mode=='trial':
        pose(float(args[1]) if len(args)>1 else 0);render('trial',840,16,94)
    elif mode=='still':
        pose(0);render('console',1500,40,96)
    else:
        for i in range(1,53):
            pose(i/52);render('console%02d'%i,720,7,85)
else:
    exec((base/'projects.py').read_text())
