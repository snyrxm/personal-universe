"""Inspect browser-downloaded artifacts; requires Pillow. Run after browser.cjs."""
from pathlib import Path
import xml.etree.ElementTree as ET
from PIL import Image
root=Path('release/snowflake-review')
for name in ('draw','procedural','growth'):
 with Image.open(root/(name+'.png')) as image:
  assert image.format=='PNG' and image.size==(2048,2048), name
  rgb=image.convert('RGB')
  # Nonempty artwork with dark, unannotated corners and full framing margin.
  assert max(rgb.getpixel((0,0)))<50, name
  assert max(high for low,high in rgb.getextrema())>100, name
  for corner in [(0,0,20,20),(2028,0,2048,20),(0,2028,20,2048),(2028,2028,2048,2048)]:
   assert max(high for low,high in rgb.crop(corner).getextrema())<60,name
for name in ('draw','procedural','seed-a'):
 svg=ET.parse(root/(name+'.svg')).getroot()
 ns='{http://www.w3.org/2000/svg}'
 assert svg.tag==ns+'svg'
 assert len(svg.findall('.//'+ns+'polyline'))>0
 assert not svg.findall('.//'+ns+'image')
 assert svg.find(ns+'g').attrib['transform']=='scale(1,-1)'
print('All three 2048px PNGs and vector SVG structures verified.')
