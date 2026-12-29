import base64,io,json
from PIL import Image
def u(f):
    b=io.BytesIO();Image.open(f).convert('RGB').save(b,'JPEG',quality=88);return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
import glob,os
FT=''.join("@font-face{font-family:'Be Vietnam Pro';font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n"%(w,base64.b64encode(open(f'fonts/be-vietnam-pro-{k}-{w}-normal.woff2','rb').read()).decode(),u_) for w in(400,600) for k,u_ in(('latin','U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2212'),('vietnamese','U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB')))
FT+=''.join("@font-face{font-family:Phudu;font-weight:700;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n"%(base64.b64encode(open(f'fonts/phudu-{k}-700-normal.woff2','rb').read()).decode(),r) for k,r in(('latin','U+0000-00FF,U+2000-206F'),('vietnamese','U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9')))
h=open('page.html').read().replace('/*FONT*/',FT).replace('/*ENGINE*/',open('engine.js').read()).replace('/*GRAIN*/',open('grain.js').read()).replace('/*AI*/',open('ai.js').read()).replace('/*CORE*/',open('core.js').read()).replace('/*PLAN*/',open('plan.js').read()+open('keep.js').read()+open('film.js').read()+open('rescue.js').read()).replace('/*DEMO*/null',json.dumps([u('mau.jpg'),u('truoc.jpg'),u('sau.jpg')]))
open('index.html','w').write(h);print(len(h))

t=lambda f:open('ai/'+f).read()
one=h.replace('<!--INLINE_AI-->',''.join(f'<script type="text/plain" data-f="ai/{f}">'+t(f)+'</script>' for f in('vision.js','wasm-loader.js','wasm.js','model.js','face.js')))
open('mot-tep.html','w').write(one);print('mot-tep',len(one))
