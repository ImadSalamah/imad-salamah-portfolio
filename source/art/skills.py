# A set of neutral key blanks for accessible, live legends in the portfolio.
# Invoked by render.py, using the same materials and mould as the opening macro pad.
studio(1.25)
cam.data.type='ORTHO'
cam.data.ortho_scale=1.26
cam.location=(0,-4.4,11)
aim(cam,(0,0,.15))
env.inputs[1].default_value=.27
for shade,material in [('graphite',cap),('amber',orange),('porcelain',chalk)]:
    key=keytop(material)
    render('key-'+shade,360,56,94)
    bpy.data.objects.remove(key,do_unlink=True)
