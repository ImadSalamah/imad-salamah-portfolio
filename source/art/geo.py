def mesh(n,vs,fs,a,bevel=0,s=4,smooth=True,weighted=True):
    data=bpy.data.meshes.new(n);data.from_pydata(vs,[],fs);data.update()
    ob=bpy.data.objects.new(n,data);sc.collection.objects.link(ob)
    data.materials.append(a)
    if smooth:data.polygons.foreach_set('use_smooth',[True]*len(data.polygons))
    if bevel:
        mod=ob.modifiers.new('round','BEVEL')
        mod.width=bevel;mod.segments=s;mod.limit_method='ANGLE';mod.angle_limit=.35;mod.harden_normals=True
        if weighted:ob.modifiers.new('rolled normals','WEIGHTED_NORMAL').keep_sharp=True
    return ob
def move(ob,pos,rot):
    ob.location=pos;ob.rotation_euler=rot;return ob
def box(n,p,size,a,r=.02,s=4,rot=(0,0,0)):
    x,y,z=[v*.5 for v in size]
    v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return move(mesh(n,v,f,a,r,s,bool(r)),p,rot)
def cyl(n,p,r,d,a,bev=.02,axis='x',N=64):
    v=[(r*cos(i*2*pi/N),r*sin(i*2*pi/N),t*d/2) for t in (-1,1) for i in range(N)]
    f=[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]+[tuple(range(N-1,-1,-1)),tuple(range(N,2*N))]
    return move(mesh(n,v,f,a,bev,5),p,{'x':(0,pi/2,0),'y':(pi/2,0,0),'z':(0,0,0)}[axis])
def tube(n,points,r,a,bez=False,loop=False,res=3):
    c=bpy.data.curves.new(n,'CURVE');c.dimensions='3D';c.resolution_u=14;c.bevel_depth=r;c.bevel_resolution=res;c.use_fill_caps=True
    sp=c.splines.new('BEZIER' if bez else 'POLY')
    if bez:
        sp.bezier_points.add(len(points)-1)
        for x,y in zip(sp.bezier_points,points):
            x.co=y;x.handle_left_type=x.handle_right_type='AUTO'
    else:
        sp.points.add(len(points)-1)
        for x,y in zip(sp.points,points):x.co=tuple(y)+(1,)
    sp.use_cyclic_u=loop
    o=bpy.data.objects.new(n,c);sc.collection.objects.link(o);o.data.materials.append(a);return o
