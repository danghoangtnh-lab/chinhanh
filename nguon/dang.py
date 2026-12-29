"""Dựng trang thật ở thư mục gốc: python3 nguon/dang.py"""
import os,re,subprocess
here=os.path.dirname(os.path.abspath(__file__));os.chdir(here)
if not os.path.exists('ai'):os.symlink('../ai','ai')
subprocess.check_call(['python3','build.py'])
U='https://danghoangtnh-lab.github.io/chinhanh/'
h=re.sub(r'<meta name="claude:search"[^>]*>\n?','',open('index.html').read())
T='Cứu rỗi người yêu, giải pháp cho đàn ông có vợ';D='Đưa tấm ảnh chụp hỏng vào, web kéo sáng mặt, chép màu từ một ảnh bạn thích, rồi chỉ cách chụp lại. Miễn phí, không đóng dấu.'
h=h.replace('</title>',f'''</title>
<meta name="description" content="{D}"><meta property="og:title" content="{T}"><meta property="og:description" content="{D}"><meta property="og:type" content="website"><meta property="og:url" content="{U}"><meta property="og:image" content="{U}og.jpg"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#f0c3a0">
<link rel="icon" href="icon.svg" type="image/svg+xml">''',1)
open('../index.html','w').write(h);os.remove('index.html');os.remove('mot-tep.html')
