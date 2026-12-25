# A family of tactile project keys. Called by render.py in Blender.
key=mode
def ball(n,p,scale,a):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36,ring_count=20,location=p)
    ob=bpy.context.object;ob.name=n;ob.scale=scale;ob.data.materials.append(a)
    for f in ob.data.polygons:f.use_smooth=True
    return ob
def base_key(title):
    slab((0,0,-1.47),3.26,3.26,.35,.23,frame,.087)
    slab((0,0,-1.335),3.18,3.18,.317,.076,accent,.025)
    slab((0,0,-1.245),3.225,3.225,.345,.147,metal,.05)
    slab((0,0,-1.165),3.03,3.03,.305,.125,ink,.037)
    slab((0,0,-1.037),2.65,2.65,.226,.22,sleeve,.055)
    for s in (1,-1):
        for h in (1,-1):
            disk((s*1.44,h*1.44,-1.165),.056,.018,chrome,.007)
            disk((s*1.44,h*1.44,-1.154),.029,.011,ink,.002,6)
    k=keytop(cap);k.scale=(2.53,2.53,1.23);k.location.z=-1.083
    letter(title,(0,-1.457,-.805),.236,ivory,'mono',(pi/2-.36,0,0),1.13)
    for j in range(4):
        box('Indicator',(-.987+j*.113,-1.455,-.8),(.048,.02,.141),glow if j==0 else metal,.008,3,(-.36,0,0))
    for j in range(7):
        box('Grooves',(1.454,-.91+j*.111,-.79),(.022,.049,.22),sleeve,.009,3,(0,-.38,0))
def tooth():
    enamel=mat('Enamel','fff8ed',.195,.09,0)
    sel=[]
    bpy.ops.object.select_all(action='DESELECT')
    for x in [-1,1]:
        for y in [-1,1]:
            sel.append(ball('Crown',(.434*x,.363*y,.624+(.075 if (x==1 and y==1) else 0)),(.664,.637,.742),enamel))
            sel.append(ball('Base',(.371*x,.34*y,.011),(.562,.501,.604),enamel))
        ob=ball('Root',(.545*x,0,-.547),(.317,.513,.998),enamel)
        ob.rotation_euler[1]=-.13*x;sel.append(ob)
    sel.append(ball('Heart',(0,0,.325),(.836,.848,.78),enamel))
    for o in sel:o.select_set(True)
    bpy.context.view_layer.objects.active=sel[0]
    bpy.ops.object.join()
    ob=sel[0];bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    ob.data.remesh_voxel_size=.043;bpy.ops.object.voxel_remesh()
    for p in ob.data.polygons:p.use_smooth=True
    mod=ob.modifiers.new('Enamel','SMOOTH');mod.iterations=26;mod.factor=1.05
    mod=ob.modifiers.new('Finishing','SUBSURF');mod.render_levels=1
    ob.rotation_euler=(.22,-.21,.18);ob.scale=(.866,.866,.802);ob.location.z=.905
    hoop=tor((0,0,0),1.27,.061,orange)
    hoop.rotation_euler=(.23,-.37,.18);hoop.location.z=.842
    for dims in [(.528,.148,.165),(.172,.148,.537)]:box('Plus',(-1.243,-.158,1.87),dims,orange,.045,5,(0,.15,.15))
def retail():
    for j,h in enumerate((.778,1.574,1.26,2.284)):
        x=-.9+j*.601
        slab((x,.18,h/2-.453),.503,.776,.085,h,[metal,white,frame,orange][j],.062)
        slab((x,.18,h-.451),.34,.615,.032,.012,accent if j==3 else chrome,.004)
        for y in range(3):slab((x,.08+y*.09,h-.437),.19,.018,.008,.011,ink if j!=3 else legend,.003)
    nodes=[(-1.23,-.48,-.14),(-.34,-.48,.624),(.305,-.48,.345),(1.162,-.48,1.269)]
    tube('Series',nodes,.047,accent)
    for x,y,z in nodes:
        cyl('Report',(x,y,z),.12,.124,orange,.024,'y')
        cyl('Bright',(x,y-.067,z),.064,.025,legend,.01,'y')
def nursery():
    leaf1=mat('Olive','679347',.32,.10)
    leaf2=mat('Deep green','306747',.39,.07)
    leaf3=mat('Spring','8aab48',.32,.09)
    vein=mat('Veins','bfce60',.42)
    soil=mat('Loam','251913',.57,0,grain=41)
    bpy.ops.mesh.primitive_cone_add(vertices=80,radius1=.593,radius2=.792,depth=.909,location=(0,0,0))
    pot=bpy.context.object;pot.data.materials.append(orange)
    bev=pot.modifiers.new('Base bevel','BEVEL');bev.width=.06;bev.segments=6
    for f in pot.data.polygons:f.use_smooth=True
    disk((0,0,.372),.823,.185,orange,.037)
    disk((0,0,.462),.758,.036,soil,.016)
    tor((0,0,.464),.785,.028,orange)
    for j in range(42):
        t=2*pi*j/42
        tube('Fluted pot',[(r*cos(t),r*sin(t),z) for r,z in ((.607,-.367),(.736,.216))],.015,accent)
    def leaf(p,theta,rise,length,w,a):
        # Each leaf curves around its own midrib, with a narrow fold at the vein.
        v=[];f=[];axis=[]
        for j in range(19):
            t=j/18
            s=sin(pi*t)**.77
            for i,u in enumerate([-1,-.56,0,.56,1]):
                x=length*t;y=u*(s+.003)*w
                z=rise*t+length*.227*sin(pi*t)+abs(u)**1.23*s*w*.35
                pt=(p[0]+cos(theta)*x-sin(theta)*y,p[1]+sin(theta)*x+cos(theta)*y,p[2]+z)
                v.append(pt)
                if i==2:axis.append((pt[0],pt[1],pt[2]+.007))
                if i>0 and j>0:
                    k=len(v)-1;f.append((k-6,k-1,k,k-5))
        obj=mesh('Leaf',v,f,a)
        obj.modifiers.new('Flesh','SOLIDIFY').thickness=.015
        sub=obj.modifiers.new('Surface','SUBSURF');sub.render_levels=1
        tube('Midrib',axis[:-4],.009,vein)
    tube('Stem',[(0,0,.46),(-.066,.072,.963),(.087,.021,1.543),(.413,.042,1.887)],.035,leaf2,True)
    for j in range(12):
        z=.655+j*.085;t=j*2.405
        length=1.01-j*.024
        leaf((.113*sin(z*4.3+.483)+.025,.013,z),t,.092+(j%4)*.09,length,.278,[leaf2,leaf1,leaf3,leaf1][j%4])
    def bloom(p,s,t):
        tube('Stem',[(.065,0,1.282),p],.022,leaf2)
        for j in range(7):
            theta=t+2*pi*j/7
            petal=ball('Jasmine',(p[0]+s*.15*cos(theta),p[1]+.084*s*sin(theta),p[2]+.135*s*sin(theta)),(.094*s,.057*s,.171*s),ivory)
            petal.rotation_euler=Euler((-.56,0,0)).to_quaternion().__matmul__(Euler((0,pi/2-theta+.37,0)).to_quaternion()).to_euler()
        ball('Gold',(p[0],p[1]-.062,p[2]+.038),(.066*s,)*3,accent)
    bloom((.46,-.14,1.916),1.17,.22);bloom((-.41,-.08,1.687),.976,.03);bloom((.058,.229,2.021),.65,.01)
studio(5.88)
cam.location=(0,-15,6.82);aim(cam,(0,0,.089))
cam.data.lens=36*cam.location.length/5.905
light('Window',(4,-6,6),292,4,5,(.9,.94,1))
light('Toplight',(-1,5,5),352,2,1,(1,.98,.96))
rig=group('Display')
obj={'clinic':tooth,'retail':retail,'nursery':nursery}[key]()
if obj:obj.parent=rig
base_key({'clinic':'CLINIC','retail':'RETAIL','nursery':'NURSERY'}[key])
enclose(rig)
def pose(t):
    rig.rotation_euler=(radians(-1+6*t*t),radians(-4+8*t),radians(-18-83*t))
    rig.location.z=.035+.09*t*t
if 'test' in args:
    pose(0);render(key+'test',562,6,88)
else:
    pose(0);render(key,1000,24,93)
    for i in range(41):
        if i==20:continue
        pose((i-20)/20)
        render(key+'%02d'%i,510,6,79)
