# Gói MediaPipe (Apache-2.0) thành tệp .js để chạy được cả khi mở thẳng từ ổ đĩa, không cần mạng.
import sys,gzip,base64,shutil,os
P,M,F=sys.argv[1:4] # F: blaze_face_short_range.tflite;o='ai/'
z=lambda f:base64.b64encode(gzip.compress(open(f,'rb').read(),9)).decode()
c=P+'/vision_bundle.cjs';c=c if os.path.exists(c) else P+'/vision_bundle.js'
open(o+'vision.js','w').write('window.MPV=(()=>{const module={exports:{}},exports=module.exports;'+open(c).read().split('//# sourceMappingURL')[0]+'\n;return module.exports})();')
shutil.copyfile(P+'/wasm/vision_wasm_internal.js',o+'wasm-loader.js')
open(o+'wasm.js','w').write('window.MP_WASM="'+z(P+'/wasm/vision_wasm_internal.wasm')+'";')
open(o+'model.js','w').write('window.MP_MODEL="'+z(M)+'";')
if os.path.exists(P+'/LICENSE'):shutil.copyfile(P+'/LICENSE',o+'LICENSE.txt')
open(o+'face.js','w').write('window.MP_FACE="'+base64.b64encode(open(F,'rb').read()).decode()+'";')
