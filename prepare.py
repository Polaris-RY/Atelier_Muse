"""Optional, offline asset build from the supplied Word mood board."""
from pathlib import Path
from PIL import Image, ImageFilter, ImageDraw, ImageOps
import io, zipfile, sys
import numpy as np
from scipy.ndimage import gaussian_filter

out = Path('art')
out.mkdir(exist_ok=True)
with zipfile.ZipFile(sys.argv[1]) as z:
    for i in range(1, 9):
        with z.open(f'word/media/image{i}.jpeg') as member:
            if not member._expected_crc:  # Word export omitted JPEG checksums
                member._expected_crc = None
            im = Image.open(io.BytesIO(member.read())).convert('RGB')
        if i==5: im=im.crop((0,340,1260,2020))
        im.thumbnail((1000,1600))
        im.save(out/f'look{i}.webp',quality=91)

# Source waist anchors, garment perimeter, and visible mannequin lines.
cuts={1:((354,454,391), '''326 239 334 228 366 246 399 224 538 200 545 266 500 261 459 341 454 382 496 420 705 786 685 817 794 1026 746 1046 816 1184 816 1301 776 1318 816 1390 704 1389 638 1384 488 1399 457 1390 295 1403 288 1371 167 1360 109 1339 123 1321 50 1274 76 1240 24 1217 127 1066 53 1027 127 914 103 872 137 833 143 727 245 588 209 552 329 407 354 392 352 352 327 285 312 267''', '''384 39 447 46 456 111 528 155 558 341 553 529 531 476 507 296 452 359 337 432 345 330 322 168 392 120'''),
2:((320,406,339),'''285 187 341 211 371 183 403 177 426 192 452 235 406 345 495 468 480 498 560 664 816 1064 816 1331 770 1333 781 1353 650 1378 509 1403 500 1383 262 1379 37 1350 48 1316 0 1308 0 1197 51 1155 12 1121 178 805 252 562 245 467 275 394 324 338 301 276 277 232''','''347 63 398 45 417 93 492 128 447 250 279 224 283 152 348 119'''),
3:((306,424,345),'''265 198 303 171 345 209 454 125 465 91 483 85 479 125 449 175 468 208 457 255 423 329 462 386 448 411 501 517 544 808 592 983 698 1184 781 1321 729 1348 621 1340 565 1372 389 1362 325 1382 233 1350 166 1355 188 1323 92 1369 76 1343 226 1248 283 887 262 559 241 459 266 383 306 342 276 254 262 239''','''326 0 403 0 424 61 504 91 520 377 538 493 509 602 234 541 221 343 230 115 319 70'''),
6:((340,450,379),'''199 94 271 114 326 75 370 169 415 223 523 187 528 248 491 255 449 336 458 380 502 456 535 728 592 1107 662 1296 774 1395 686 1401 595 1440 406 1427 332 1416 181 1434 240 1380 83 1318 198 1226 153 1217 305 1010 349 708 321 596 294 495 339 374 303 270 280 252 211 298 233 227 146 231 265 163''','''356 70 435 68 449 132 521 174 521 383 538 645 268 675 243 390 268 168 352 120'''),
7:((321,401,352),'''292 243 344 161 449 147 470 163 474 222 404 352 446 415 602 697 584 714 643 919 814 1334 688 1356 617 1389 458 1372 363 1334 190 1322 15 1250 112 1173 58 1155 101 974 79 941 210 713 129 651 272 493 319 351 314 306;338 225 423 167 452 163 462 202 434 262 366 325 347 275''','''360 104 411 82 431 130 476 160 476 230 378 340 314 348 284 230 361 154'''),
8:((323,430,360),'''296 207 430 101 516 134 516 167 482 170 432 349 462 393 503 527 480 569 530 758 549 1106 631 1312 745 1396 656 1407 522 1395 475 1385 338 1403 125 1388 30 1367 55 1328 156 1341 217 1096 280 827 251 539 252 451 322 353 309 274''','''348 46 424 41 435 89 528 139 558 493 541 559 254 595 237 116 347 88''')}
for k,((l,r,y),coords,pose) in cuts.items():
    im=Image.open(out/f'look{k}.webp')
    arr=np.asarray(im,dtype=float)
    gray=arr.mean(2)
    def mask(s):
        m=Image.new('L',im.size)
        for i,poly in enumerate(s.split(';')): ImageDraw.Draw(m).polygon(list(map(int,poly.split())),0 if i else 255)
        return m.filter(ImageFilter.GaussianBlur(1.6))
    m=mask(coords)
    # Fill cropped train edges with reflected folds, keeping the source board separate.
    layer=im.copy();layer.putalpha(m)
    if k in (1,2):
        layer=ImageOps.expand(layer,(90,0,140,0))
        # Extend each scan line from the last visible fold to the new perimeter.
        a=np.array(layer)
        if k==1:
            a[1366:1392,720:906,:3]=np.asarray(im)[1339:1365,630:816]
            rim=[(1092,758),(1294,883),(1320,832),(1388,897),(1390,815)]
        else:
            rim=[(1028,792),(1284,925),(1331,814)]
        for row in range(rim[0][0],rim[-1][0]+1):
            end=int(np.interp(row,*zip(*rim)))+90
            start=np.flatnonzero(a[row,:,3]>210)[-1]-1
            if end>start:
                cols=np.arange(end-start)
                a[row,start:end]=a[row,start-cols]
                a[row,end-3:end,:3]//=2
                a[row,start:end,3]=255
            a[row,end:,3]=0
        if k==2:
            for row in range(1197,1308):
                a[row,1:91]=a[row,180:90:-1]
                a[row,:int(np.interp(row,[1197,1299,1308],[90,16,90])),3]=0
        layer=Image.fromarray(a)
    if k==6:
        layer.putalpha(Image.fromarray(np.minimum(np.asarray(m),np.clip((255-gray)*5,0,255).astype('uint8'))))
    layer.save(out/f'dress{k}.webp',quality=96)
    man=Image.new('RGB',im.size,(61,49,39))
    alpha=np.maximum(0,gaussian_filter(gray,11)-gray-2)*2.25
    man.putalpha(Image.fromarray((np.clip(alpha,0,215)*np.asarray(mask(pose),dtype=float)/255).astype('uint8')))
    man.save(out/f'form{k}.webp',quality=92)

rng=np.random.default_rng(19)
tile=rng.normal(0,1,(540,540))
grain=tile*6+gaussian_filter(tile,1)*18+gaussian_filter(tile,6)*36
Image.fromarray(np.clip(grain+204,0,255).astype('uint8')).save(out/'paper.webp',quality=88)
