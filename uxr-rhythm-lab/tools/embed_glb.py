# 把 assets/yangguagua_rig.glb 转成 base64 脚本，供 file:// 双击打开时使用
import base64, os
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, '..', 'assets', 'yangguagua_rig.glb')
dst = os.path.join(here, '..', 'assets', 'yangguagua_rig.glb.js')
b = open(src, 'rb').read()
with open(dst, 'w') as f:
    f.write('/* 阳呱呱 3D 模型（glTF 二进制的 base64 版本），由 tools/embed_glb.py 生成，供 file:// 直接打开时使用 */\n')
    f.write('window.RP_GLB_B64="' + base64.b64encode(b).decode() + '";\n')
print('glb', len(b), 'bytes')
